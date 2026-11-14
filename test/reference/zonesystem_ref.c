/*
    The zone system module (src/iop/zonesystem.c of libre-dt-lab at dcfcc2b51,
    which is darktable's own module, un-deprecated), run over fixed params and
    pixels and printed as JSON for the extension's tests.

    zonesystem.c: Copyright (C) 2010-2024 darktable developers.
    colorspaces_inline_conversions.h: Copyright (C) 2010-2024 darktable developers.
    Both GPL-3.0-or-later. Single precision throughout, as darktable runs it;
    build with -ffp-contract=off so no multiply-add is fused.
*/
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef float dt_aligned_pixel_t[4];
typedef float dt_colormatrix_t[4][4];

#define MAX_ZONE_SYSTEM_SIZE 24
#define CLAMPS(A, L, H) ((A) > (L) ? ((A) < (H) ? (A) : (H)) : (L))
#define for_each_channel(_var) for(size_t _var = 0; _var < 4; _var++)

/* ── src/iop/zonesystem.c (verbatim but for the pipe plumbing) ─────────────── */

typedef struct dt_iop_zonesystem_params_t
{
  int size;
  float zone[MAX_ZONE_SYSTEM_SIZE + 1];
} dt_iop_zonesystem_params_t;

typedef struct dt_iop_zonesystem_data_t
{
  dt_iop_zonesystem_params_t params;
  float rzscale;
  float zonemap_offset[MAX_ZONE_SYSTEM_SIZE];
  float zonemap_scale[MAX_ZONE_SYSTEM_SIZE];
} dt_iop_zonesystem_data_t;

static inline int _iop_zonesystem_zone_index_from_lightness(float lightness, float *zonemap, int size)
{
  for(int k = 0; k < size - 1; k++)
    if(zonemap[k + 1] >= lightness) return k;
  return size - 1;
}

static inline void _iop_zonesystem_calculate_zonemap(dt_iop_zonesystem_params_t *p, float *zonemap)
{
  int steps = 0;
  int pk = 0;

  for(int k = 0; k < p->size; k++)
  {
    if((k > 0 && k < p->size - 1) && p->zone[k] == -1)
      steps++;
    else
    {
      zonemap[k] = k == 0 ? 0.0 : k == (p->size - 1) ? 1.0 : p->zone[k];

      for(int l = 1; l <= steps; l++)
        zonemap[pk + l] = zonemap[pk] + (((zonemap[k] - zonemap[pk]) / (steps + 1)) * l);

      pk = k;
      steps = 0;
    }
  }
}

static void commit_params(dt_iop_zonesystem_params_t *p, dt_iop_zonesystem_data_t *d)
{
  d->params = *p;
  d->rzscale = (d->params.size - 1) / 100.0f;

  float zonemap[MAX_ZONE_SYSTEM_SIZE] = { -1 };
  _iop_zonesystem_calculate_zonemap(&(d->params), zonemap);

  const int size = d->params.size;

  for(int k = 0; k < size - 1; k++) d->zonemap_scale[k] = (zonemap[k + 1] - zonemap[k]) * (size - 1);
  for(int k = 0; k < size - 1; k++)
    d->zonemap_offset[k] = 100.0f * ((k + 1) * zonemap[k] - k * zonemap[k + 1]);
}

static void process(const dt_iop_zonesystem_data_t *const d, const float *const in, float *const out,
                    const size_t npixels)
{
  const int size = d->params.size;
  for(size_t k = 0; k < (size_t)4 * npixels; k += 4)
  {
    const int rz = CLAMPS(in[k] * d->rzscale, 0, size - 2);
    const float zs = ((rz > 0) ? (d->zonemap_offset[rz] / in[k]) : 0) + d->zonemap_scale[rz];
    for_each_channel(c)
    {
      out[k + c] = in[k + c] * zs;
    }
  }
}

/* ── common/colorspaces_inline_conversions.h (release-5.6.1) ─────────────── */

static const dt_aligned_pixel_t d50 = { 0.9642f, 1.0f, 0.8249f };
static const dt_aligned_pixel_t d50_inv = { 1.0f / 0.9642f, 1.0f, 1.0f / 0.8249f };

static inline void dt_apply_transposed_color_matrix(const dt_aligned_pixel_t in, const dt_colormatrix_t matrix,
                                                    dt_aligned_pixel_t out)
{
  for(size_t r = 0; r < 3; r++)
    out[r] = matrix[0][r] * in[0] + matrix[1][r] * in[1] + matrix[2][r] * in[2];
}

static inline void dt_XYZ_to_Lab(const dt_aligned_pixel_t XYZ, dt_aligned_pixel_t Lab)
{
  const float epsilon = 216.0f / 24389.0f;
  const float kappa = 24389.0f / 27.0f;
  dt_aligned_pixel_t f;
  for_each_channel(i)
  {
    const float x = XYZ[i] * d50_inv[i];
    f[i] = x > epsilon ? cbrtf(x) : (kappa * x + 16.0f) / 116.0f;
  }
  static const dt_aligned_pixel_t coeff = { 116.0f, 500.0f, -200.0f, 0.0f };
  static const dt_aligned_pixel_t offset = { 16.0f, 0.0f, 0.0f, 0.0f };
  const dt_aligned_pixel_t tmp1 = { f[1], f[0], f[2], f[3] };
  const dt_aligned_pixel_t tmp2 = { 0.0f, f[1], f[1], 0.0f };
  for_each_channel(c)
    Lab[c] = (coeff[c] * (tmp1[c] - tmp2[c])) - offset[c];
}

static inline float lab_f_inv(const float x)
{
  const float epsilon = 0.20689655172413796f;
  const float kappa = 24389.0f / 27.0f;
  return (x > epsilon) ? x * x * x : (116.0f * x - 16.0f) / kappa;
}

static inline void dt_Lab_to_XYZ(const dt_aligned_pixel_t Lab, dt_aligned_pixel_t XYZ)
{
  dt_aligned_pixel_t f = { Lab[1], Lab[0], Lab[2], Lab[3] };
  static const dt_aligned_pixel_t offset = { 0.0f, 16.0f, 0.0f, 0.0f };
  static const dt_aligned_pixel_t coeff = { 1.0f / 500.0f, 1.0f / 116.0f, -1.0f / 200.0f, 0.0f };
  static const dt_aligned_pixel_t add_coeff = { 1.0f, 0.0f, 1.0f, 0.0f };
  dt_aligned_pixel_t scaled;
  for_each_channel(c) scaled[c] = (f[c] + offset[c]) * coeff[c];
  dt_aligned_pixel_t inv;
  for_each_channel(c) inv[c] = lab_f_inv(scaled[c] + scaled[1] * add_coeff[c]);
  for_each_channel(c) XYZ[c] = d50[c] * inv[c];
}

static const dt_colormatrix_t sRGB_to_xyz_transposed = { { 0.4360747f, 0.2225045f, 0.0139322f },
                                                         { 0.3850649f, 0.7168786f, 0.0971045f },
                                                         { 0.1430804f, 0.0606169f, 0.7141733f } };

static const dt_colormatrix_t xyz_to_srgb_transposed = { { 3.1338561f, -0.9787684f, 0.0719453f },
                                                         { -1.6168667f, 1.9161415f, -0.2289914f },
                                                         { -0.4906146f, 0.0334540f, 1.4052427f } };

/* ── the run ──────────────────────────────────────────────────────────────── */

typedef struct
{
  const char *name;
  int size;
  int markers;
  int index[8];
  float value[8];
} case_t;

static const case_t CASES[] = {
  { "no markers", 10, 0, { 0 }, { 0 } },
  { "middle border up", 10, 1, { 5 }, { 0.65f } },
  { "contrast", 10, 2, { 3, 7 }, { 0.2f, 0.85f } },
  { "adjacent markers", 10, 3, { 1, 2, 8 }, { 0.05f, 0.12f, 0.95f } },
  { "four borders", 4, 1, { 1 }, { 0.5f } },
  { "twenty-four borders", 24, 3, { 6, 12, 20 }, { 0.2f, 0.6f, 0.9f } },
  { "markers past the last border", 8, 3, { 3, 7, 10 }, { 0.3f, 0.9f, 0.99f } },
  { "compressed zone", 15, 2, { 4, 5 }, { 0.3f, 0.3001f } },
  { "marker at its own place", 10, 1, { 4 }, { 4.0f / 9.0f } },
  { "big lift", 6, 1, { 1 }, { 0.9f } },
  { "deep shadows", 12, 2, { 1, 10 }, { 0.002f, 0.999f } },
};

static unsigned int rng_state = 12345u;
static float rnd(void)
{
  rng_state = rng_state * 1664525u + 1013904223u;
  return (float)((rng_state >> 8) & 0xFFFFFF) / 16777216.0f;
}

static void print_floats(const float *v, int n)
{
  printf("[");
  for(int i = 0; i < n; i++) printf("%s%.9g", i ? "," : "", v[i]);
  printf("]");
}

#define N_LAB 640
#define N_RGB 320

int main(void)
{
  static float lab_in[4 * N_LAB], rgb_in[4 * N_RGB];
  int n = 0;
  const float fixed_L[] = { -10.0f, -0.5f, 0.0f, 1e-4f, 0.5f, 1.0f, 5.0f, 11.0f, 50.0f, 99.9f, 100.0f, 100.5f, 105.0f, 130.0f };
  for(size_t i = 0; i < sizeof(fixed_L) / sizeof(fixed_L[0]); i++, n++)
  {
    lab_in[4 * n] = fixed_L[i];
    lab_in[4 * n + 1] = 20.0f * rnd() - 10.0f;
    lab_in[4 * n + 2] = 20.0f * rnd() - 10.0f;
    lab_in[4 * n + 3] = 0.0f;
  }
  // every zone border of every size, exactly and just either side
  for(int s = 4; s <= MAX_ZONE_SYSTEM_SIZE && n + 3 <= N_LAB - 200; s += 2)
    for(int k = 1; k < s - 1 && n + 3 <= N_LAB - 200; k++)
    {
      const float border = 100.0f * k / (s - 1);
      const float at[3] = { nextafterf(border, -1.0f), border, nextafterf(border, 200.0f) };
      for(int j = 0; j < 3; j++, n++)
      {
        lab_in[4 * n] = at[j];
        lab_in[4 * n + 1] = 60.0f * rnd() - 30.0f;
        lab_in[4 * n + 2] = 60.0f * rnd() - 30.0f;
        lab_in[4 * n + 3] = 0.0f;
      }
    }
  for(; n < N_LAB; n++)
  {
    lab_in[4 * n] = 125.0f * rnd() - 5.0f;
    lab_in[4 * n + 1] = 160.0f * rnd() - 80.0f;
    lab_in[4 * n + 2] = 160.0f * rnd() - 80.0f;
    lab_in[4 * n + 3] = 0.0f;
  }
  for(int i = 0; i < N_RGB; i++)
  {
    const int grey = i % 8 == 0;
    const float g = 1.7f * rnd() - 0.05f;
    for(int c = 0; c < 3; c++) rgb_in[4 * i + c] = grey ? g : 1.65f * rnd() - 0.05f;
    rgb_in[4 * i + 3] = 0.0f;
  }

  printf("{\"lab\":");
  print_floats(lab_in, 4 * N_LAB);
  printf(",\"rgb\":");
  print_floats(rgb_in, 4 * N_RGB);
  printf(",\"cases\":[");
  for(size_t c = 0; c < sizeof(CASES) / sizeof(CASES[0]); c++)
  {
    const case_t *cs = &CASES[c];
    dt_iop_zonesystem_params_t p;
    p.size = cs->size;
    for(int k = 0; k <= MAX_ZONE_SYSTEM_SIZE; k++) p.zone[k] = -1.0f;
    for(int m = 0; m < cs->markers; m++) p.zone[cs->index[m]] = cs->value[m];

    dt_iop_zonesystem_data_t d;
    commit_params(&p, &d);
    float zonemap[MAX_ZONE_SYSTEM_SIZE] = { -1 };
    _iop_zonesystem_calculate_zonemap(&p, zonemap);

    static float lab_out[4 * N_LAB];
    process(&d, lab_in, lab_out, N_LAB);

    static float rgb_out[4 * N_RGB];
    for(int i = 0; i < N_RGB; i++)
    {
      dt_aligned_pixel_t xyz, lab, mapped, back;
      dt_apply_transposed_color_matrix(rgb_in + 4 * i, sRGB_to_xyz_transposed, xyz);
      xyz[3] = 0.0f;
      dt_XYZ_to_Lab(xyz, lab);
      lab[3] = 0.0f;
      process(&d, lab, mapped, 1);
      dt_Lab_to_XYZ(mapped, back);
      dt_apply_transposed_color_matrix(back, xyz_to_srgb_transposed, rgb_out + 4 * i);
      rgb_out[4 * i + 3] = 0.0f;
    }

    // the nearest border to a pointer at x, as the press handler finds it
    float nearest[101];
    for(int i = 0; i <= 100; i++)
    {
      const float x = i / 100.0f;
      int k = _iop_zonesystem_zone_index_from_lightness(x, zonemap, p.size);
      const float zw = zonemap[k + 1] - zonemap[k];
      if(x > zonemap[k] + (zw / 2)) k++;
      nearest[i] = (float)k;
    }

    printf("%s{\"name\":\"%s\",\"size\":%d,\"zone\":", c ? "," : "", cs->name, p.size);
    print_floats(p.zone, MAX_ZONE_SYSTEM_SIZE + 1);
    printf(",\"zonemap\":");
    print_floats(zonemap, p.size);
    printf(",\"rzscale\":%.9g,\"scale\":", d.rzscale);
    print_floats(d.zonemap_scale, p.size - 1);
    printf(",\"offset\":");
    print_floats(d.zonemap_offset, p.size - 1);
    printf(",\"nearest\":");
    print_floats(nearest, 101);
    printf(",\"labOut\":");
    print_floats(lab_out, 4 * N_LAB);
    printf(",\"rgbOut\":");
    print_floats(rgb_out, 4 * N_RGB);
    printf("}");
  }
  printf("]}\n");
  return 0;
}
