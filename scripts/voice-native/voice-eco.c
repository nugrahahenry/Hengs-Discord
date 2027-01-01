// Hengs Discord optional Linux x86-64 worker. stdin: segment count, then (length, UTF-16LE).
// stdout: repeated uint16 byte counts and mono Opus packets, zero ends a reply.
// All IPC is little-endian. No text on argv, no user-selected model or filesystem writes.
#define _GNU_SOURCE
#include <dlfcn.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/prctl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <fcntl.h>
#include <sys/resource.h>
#include <unistd.h>
#include <signal.h>
#include "onnxruntime_c_api.h"

enum { MAX_TEXT = 240, MAX_PARTS = 8, MAX_IDS = MAX_TEXT + 10, MAX_LATENT = 216, SID = 8, STEPS = 4 };
static const OrtApi *ort;
static OrtMemoryInfo *cpu;
static OrtSession *duration_net, *encoder, *estimator, *vocoder;
static OrtValue *voice_dp, *voice_text;
static int32_t lookup[65536];
static float styles[10][50][256], prosody[10][8][16];

#define CHECK(test, code) do { if (!(test)) _exit(code); } while (0)
#define ORT(call) CHECK(ort->call == NULL, 31)

static void read_assets(void) {
    FILE *index = fopen("unicode_indexer.bin", "rb");
    CHECK(index && fread(lookup, sizeof lookup, 1, index) == 1 && fgetc(index) == EOF, 20);
    fclose(index);
    FILE *voice = fopen("voice.bin", "rb");
    const int64_t expected[] = {10, 50, 256, 10, 8, 16};
    int64_t shape[6];
    CHECK(voice && fread(shape, sizeof shape, 1, voice) == 1 &&
          memcmp(shape, expected, sizeof shape) == 0, 21);
    CHECK(fread(styles, sizeof styles, 1, voice) == 1 &&
          fread(prosody, sizeof prosody, 1, voice) == 1 && fgetc(voice) == EOF, 22);
    fclose(voice);
}

static OrtValue *tensor(void *data, size_t count, int64_t d1, int64_t d2, int64_t d3, int ids) {
    OrtValue *out;
    int64_t shape[] = {d1, d2, d3};
    ORT(CreateTensorWithDataAsOrtValue(cpu, data, count * (ids ? sizeof(int64_t) : sizeof(float)),
        shape, d3 ? 3 : d2 ? 2 : 1, ids ? ONNX_TENSOR_ELEMENT_DATA_TYPE_INT64 :
        ONNX_TENSOR_ELEMENT_DATA_TYPE_FLOAT, &out));
    return out;
}

// ORT keeps immutable tensors in these mappings. Evict completed stages from
// the worker's resident set without unlinking or modifying the operator's files.
typedef struct { void *bytes; size_t size; } Mapping;
static Mapping weights[4];

static void model(OrtEnv *env, OrtSessionOptions *opt, const char *path,
                  int index, OrtSession **network) {
    int fd = open(path, O_RDONLY | O_NOFOLLOW | O_CLOEXEC);
    struct stat info;
    CHECK(fd >= 0 && !fstat(fd, &info) && S_ISREG(info.st_mode) &&
          info.st_size > 0 && info.st_size < 100000000, 26);
    Mapping *m = &weights[index];
    m->size = (size_t)info.st_size;
    m->bytes = mmap(NULL, m->size, PROT_READ, MAP_PRIVATE, fd, 0);
    close(fd);
    CHECK(m->bytes != MAP_FAILED, 27);
    ORT(CreateSessionFromArray(env, m->bytes, m->size, opt, network));
    CHECK(!madvise(m->bytes, m->size, MADV_DONTNEED), 28);
}

static void release_pages(int index) {
    CHECK(!madvise(weights[index].bytes, weights[index].size, MADV_DONTNEED), 28);
}

static void load(void) {
    void *lib = dlopen("./libonnxruntime.so.1.32.0", RTLD_NOW | RTLD_LOCAL);
    CHECK(lib, 23);
    const OrtApiBase *(*base)(void) = dlsym(lib, "OrtGetApiBase");
    CHECK(base && strcmp(base()->GetVersionString(), "1.32.0") == 0, 24);
    ort = base()->GetApi(ORT_API_VERSION);
    CHECK(ort, 25);
    OrtEnv *env;
    OrtSessionOptions *opt;
    ORT(CreateEnv(ORT_LOGGING_LEVEL_FATAL, "voice", &env));
    ORT(CreateCpuMemoryInfo(OrtDeviceAllocator, OrtMemTypeDefault, &cpu));
    ORT(CreateSessionOptions(&opt));
    ORT(SetIntraOpNumThreads(opt, 1));
    ORT(SetInterOpNumThreads(opt, 1));
    ORT(DisableCpuMemArena(opt));
    ORT(DisableMemPattern(opt));
    ORT(SetSessionGraphOptimizationLevel(opt, ORT_DISABLE_ALL));
    ORT(AddSessionConfigEntry(opt, "session.use_ort_model_bytes_directly", "1"));
    ORT(AddSessionConfigEntry(opt, "session.use_ort_model_bytes_for_initializers", "1"));
    ORT(AddSessionConfigEntry(opt, "session.disable_prepacking", "1"));
    model(env, opt, "duration_predictor.ort", 0, &duration_net);
    model(env, opt, "text_encoder.ort", 1, &encoder);
    model(env, opt, "vector_estimator.ort", 2, &estimator);
    model(env, opt, "vocoder.ort", 3, &vocoder);
    ort->ReleaseSessionOptions(opt);
    voice_dp = tensor(prosody[SID], 128, 1, 8, 16, 0);
    voice_text = tensor(styles[SID], 12800, 1, 50, 256, 0);
}

static OrtValue *infer(OrtSession *net, const char **names, const OrtValue **values,
                       size_t n, const char *output) {
    OrtValue *out = NULL;
    ORT(Run(net, NULL, names, values, n, &output, 1, &out));
    return out;
}

static const float *samples(const OrtValue *value, size_t expected) {
    OrtTensorTypeAndShapeInfo *info;
    ONNXTensorElementDataType dtype;
    size_t count;
    const void *data;
    ORT(GetTensorTypeAndShape(value, &info));
    ORT(GetTensorElementType(info, &dtype));
    ORT(GetTensorShapeElementCount(info, &count));
    ort->ReleaseTensorTypeAndShapeInfo(info);
    CHECK(count == expected && dtype == ONNX_TENSOR_ELEMENT_DATA_TYPE_FLOAT, 32);
    ORT(GetTensorData(value, &data));
    return data;
}

typedef struct {
    int64_t ids[MAX_IDS];
    int count, length;
} Part;

// Determine the entire audio budget before emitting any speech.
static int prepare(Part *part, const uint16_t *text, int len) {
    int64_t *ids = part->ids;
    float mask[MAX_IDS];
    int n = 0;
    const char *prefix = "<id>", *suffix = "</id>";
    while (*prefix) ids[n++] = lookup[(unsigned char)*prefix++];
    for (int i = 0; i < len; i++) {
        CHECK(text[i] >= 32 && text[i] != '<' && text[i] != '>' && lookup[text[i]] >= 0, 33);
        ids[n++] = lookup[text[i]];
    }
    if (text[len - 1] > 127 || !strchr(".!?,;:", text[len - 1])) ids[n++] = lookup['.'];
    while (*suffix) ids[n++] = lookup[(unsigned char)*suffix++];
    for (int i = 0; i < n; i++) mask[i] = 1;
    OrtValue *idx = tensor(ids, n, 1, n, 0, 1);
    OrtValue *tm = tensor(mask, n, 1, 1, n, 0);
    OrtValue *dur = infer(duration_net, (const char *[]){"text_ids", "style_dp", "text_mask"},
        (const OrtValue *[]){idx, voice_dp, tm}, 3, "duration");
    const float seconds = *samples(dur, 1) / 1.09f;
    CHECK(isfinite(seconds) && seconds >= 0.12f && seconds <= 15, 34);
    ort->ReleaseValue(dur);
    ort->ReleaseValue(idx);
    ort->ReleaseValue(tm);
    part->length = (int)(seconds * 44100);
    part->count = n;
    return (part->length + 881) / 882;
}

static OrtValue *generate(Part *part) {
    const int n = part->count;
    float mask[MAX_IDS];
    for (int i = 0; i < n; i++) mask[i] = 1;
    OrtValue *tm = tensor(mask, n, 1, 1, n, 0);
    OrtValue *idx = tensor(part->ids, n, 1, n, 0, 1);
    const int frames = (part->length + 3071) / 3072;
    CHECK(frames >= 1 && frames <= MAX_LATENT, 35);
    OrtValue *embedding = infer(encoder, (const char *[]){"text_ids", "style_ttl", "text_mask"},
        (const OrtValue *[]){idx, voice_text, tm}, 3, "text_emb");
    ort->ReleaseValue(idx);
    release_pages(1);

    float latent[144 * MAX_LATENT], active[MAX_LATENT];
    for (int i = 0; i < frames * 144; i += 2) {
        const float radius = sqrtf(-2.0f * logf((rand() + 1.0) / (RAND_MAX + 2.0)));
        const float theta = 6.2831853f * (rand() / (RAND_MAX + 1.0));
        latent[i] = radius * cosf(theta);
        latent[i + 1] = radius * sinf(theta);
    }
    for (int i = 0; i < frames; i++) active[i] = 1;
    OrtValue *noise = tensor(latent, 144 * frames, 1, 144, frames, 0);
    OrtValue *lm = tensor(active, frames, 1, 1, frames, 0);
    float step, steps = STEPS;
    OrtValue *curr = tensor(&step, 1, 1, 0, 0, 0);
    OrtValue *total = tensor(&steps, 1, 1, 0, 0, 0);
    const char *names[] = {"noisy_latent", "text_emb", "style_ttl", "latent_mask",
                           "text_mask", "current_step", "total_step"};
    for (step = 0; step < steps; step++) {
        OrtValue *next = infer(estimator, names, (const OrtValue *[]){
            noise, embedding, voice_text, lm, tm, curr, total}, 7, "denoised_latent");
        ort->ReleaseValue(noise);
        noise = next;
    }
    release_pages(2);
    ort->ReleaseValue(embedding);
    ort->ReleaseValue(lm);
    ort->ReleaseValue(tm);
    ort->ReleaseValue(curr);
    ort->ReleaseValue(total);
    OrtValue *wav = infer(vocoder, (const char *[]){"latent"}, (const OrtValue *[]){noise}, 1, "wav_tts");
    ort->ReleaseValue(noise);
    return wav;
}

// Encode 20 ms packets directly. Only one short resampling window is resident.
static void packets(const float *wav, int length, int continuation) {
    float peak = 0;
    for (int i = 0; i < length; i++) {
        CHECK(isfinite(wav[i]), 40);
        peak = fmaxf(peak, fabsf(wav[i]));
    }
    CHECK(peak >= 0.001f && peak <= 4, 41);
    // Keep a short breath between phrases. Only trim complete, near-silent frames.
    if (continuation) {
        int start = 0;
        while (start < length && fabsf(wav[start]) < 0.001f) start++;
        const int skip = start > 2646 ? (start - 2646) / 882 * 882 : 0;
        if (length - skip > 5292) { wav += skip; length -= skip; }
    }
    void *lib = dlopen("libopus.so.0", RTLD_NOW | RTLD_LOCAL);
    CHECK(lib, 42);
    void *(*create)(int, int, int, int *) = dlsym(lib, "opus_encoder_create");
    int (*encode)(void *, const float *, int, unsigned char *, int) = dlsym(lib, "opus_encode_float");
    void (*destroy)(void *) = dlsym(lib, "opus_encoder_destroy");
    CHECK(create && encode && destroy, 43);
    int err;
    void *opus = create(48000, 1, 2049, &err);
    CHECK(!err && opus, 44);
    unsigned char packet[1275];
    const float gain = peak > 1 ? 1.0f / peak : 1.0f;
    for (int offset = 0; offset < length; offset += 882) {
        float mono[960] = {0};
        for (int j = 0; j < 960; j++) {
            const int i = offset + j * 147 / 160;
            if (i >= length) break;
            const float t = ((j * 147) % 160) / 160.0f;
            const float a = wav[i], b = i + 1 < length ? wav[i + 1] : 0;
            mono[j] = gain * (a + t * (b - a));
        }
        const int n = encode(opus, mono, 960, packet, sizeof packet);
        CHECK(n > 0 && n <= 1275, 45);
        const uint16_t size = (uint16_t)n;
        CHECK(fwrite(&size, 2, 1, stdout) == 1 && fwrite(packet, n, 1, stdout) == 1, 46);
        if (offset == 5 * 882) CHECK(fflush(stdout) == 0, 46);
    }
    destroy(opus);
    dlclose(lib);
    CHECK(fflush(stdout) == 0, 46);
}

int main(void) {
    struct rlimit zero = {0, 0};
    CHECK(setrlimit(RLIMIT_CORE, &zero) == 0 && prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0) == 0, 10);
    const pid_t parent = getppid();
    CHECK(parent > 1 && !prctl(PR_SET_PDEATHSIG, SIGKILL) && parent == getppid(), 10);
    read_assets();
    load();
    uint16_t count, size, text[MAX_TEXT];
    Part parts[MAX_PARTS];
    while (fread(&count, 2, 1, stdin) == 1) {
        CHECK(count > 0 && count <= MAX_PARTS, 11);
        int characters = 0, frames = 0;
        for (int i = 0; i < count; i++) {
            CHECK(fread(&size, 2, 1, stdin) == 1 && size && characters + size <= MAX_TEXT, 11);
            CHECK(fread(text, 2, size, stdin) == size, 11);
            characters += size;
            frames += prepare(&parts[i], text, size);
            CHECK(frames <= 750, 34);
        }
        release_pages(0);
        for (int i = 0; i < count; i++) {
            int length = parts[i].length;
            OrtValue *audio = generate(&parts[i]);
            packets(samples(audio, (size_t)((length + 3071) / 3072) * 3072), length, i > 0);
            ort->ReleaseValue(audio);
            release_pages(3);
        }
        const uint16_t end = 0;
        CHECK(fwrite(&end, 2, 1, stdout) == 1 && fflush(stdout) == 0, 46);
    }
    return 0;
}
