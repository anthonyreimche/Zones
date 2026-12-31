//#region src/model.ts
var e = Math.fround, t = (e) => e - 1, n = (e) => e + 1, r = {
	size: 10,
	zones: Array.from({ length: 25 }, () => -1)
}, i = (e) => typeof e == "number" && Number.isInteger(e) && e >= 4 && e <= 24;
function a(e) {
	for (let t = 1; t < e.size - 1; t++) if (e.zones[t] !== -1) return !1;
	return !0;
}
function o(t) {
	let n = Array(t.size).fill(-1), r = 0, i = 0;
	for (let a = 0; a < t.size; a++) if (a > 0 && a < t.size - 1 && t.zones[a] === -1) r++;
	else {
		n[a] = a === 0 ? 0 : a === t.size - 1 ? 1 : e(t.zones[a]);
		for (let t = 1; t <= r; t++) {
			let o = e(e(n[a] - n[i]) / (r + 1));
			n[i + t] = e(n[i] + e(o * t));
		}
		i = a, r = 0;
	}
	return n;
}
function s(t) {
	let n = o(t), r = t.size, i = [], a = [];
	for (let t = 0; t < r - 1; t++) i.push(e(e(n[t + 1] - n[t]) * (r - 1))), a.push(e(100 * e(e((t + 1) * n[t]) - e(t * n[t + 1]))));
	return {
		size: r,
		rzscale: e((r - 1) / 100),
		scale: i,
		offset: a
	};
}
function c(t, n) {
	let r = e(n * t.rzscale), i = t.size - 2;
	return Math.trunc(r > 0 ? r < i ? r : i : 0);
}
function l(t, n) {
	let r = c(t, n);
	return e((r > 0 ? e(t.offset[r] / n) : 0) + t.scale[r]);
}
function u(t, n) {
	let r = e(n);
	return e(r * l(t, r));
}
var d = [
	.9642,
	1,
	.8249
], f = [
	.4360747,
	.3850649,
	.1430804,
	.2225045,
	.7168786,
	.0606169,
	.0139322,
	.0971045,
	.7141733
];
function p(e) {
	let [t, n, r, i, a, o, s, c, l] = e, u = a * l - o * c, d = -(i * l - o * s), f = i * c - a * s, p = t * u + n * d + r * f;
	return [
		u / p,
		-(n * l - r * c) / p,
		(n * o - r * a) / p,
		d / p,
		(t * l - r * s) / p,
		-(t * o - r * i) / p,
		f / p,
		-(t * c - n * s) / p,
		(t * a - n * i) / p
	];
}
var m = p(f), h = 216 / 24389, g = 24389 / 27, _ = Math.cbrt(h), v = (e) => e > .008856451679035631 ? Math.cbrt(e) : (g * e + 16) / 116;
function y(e, t, n) {
	return 116 * v(f[3] * e + f[4] * t + f[5] * n) - 16;
}
//#endregion
//#region src/edit.ts
var b = Math.fround;
function x(e, t, n) {
	let r = t - 1;
	for (let i = 0; i < t - 1; i++) if (e[i + 1] >= n) {
		r = i;
		break;
	}
	return r < t - 1 && n > b(e[r] + b(b(e[r + 1] - e[r]) / 2)) && r++, r;
}
var S = (e, t) => t <= 0 || t >= e.size - 1;
function C(e, t, n) {
	let r = [...e.zones];
	return r[t] = n, {
		...e,
		zones: r
	};
}
function ee(e, t) {
	let n = x(o(e), e.size, t);
	return S(e, n) ? null : n;
}
function te(e, t) {
	return S(e, t) || e.zones[t] !== -1 ? e : C(e, t, o(e)[t]);
}
function w(e, t, n) {
	if (S(e, t)) return e;
	let r = o(e), i = b(n);
	return i > r[t - 1] && i < r[t + 1] ? i === e.zones[t] ? e : C(e, t, i) : e;
}
function ne(e, t, n) {
	return S(e, t) ? e : w(e, t, o(e)[t] + n);
}
function re(e, t) {
	let n = x(o(e), e.size, t);
	return S(e, n) || e.zones[n] === -1 ? null : C(e, n, -1);
}
var T = (e) => Math.min(24, Math.max(4, e));
function ie(e, t) {
	let n = [...e.zones];
	return n[T(e.size)] = -1, {
		size: T(e.size + t),
		zones: n
	};
}
function ae(e, t) {
	let n = T(Math.round(t)), r = e;
	for (; r.size !== n;) r = ie(r, Math.sign(n - r.size));
	return r;
}
function oe(e, t, n, r, i) {
	if (r) return Math.trunc(n / (1 / (t - 1)));
	for (let r = 0; r < t - 1; r++) if (n >= e[r] && n < e[r + 1]) return r;
	return i;
}
//#endregion
//#region src/params.ts
var E = "zones", D = `${E}.lab`, O = [
	"size",
	"zones",
	"active",
	"rzscale",
	"zoneMap"
], k = (e) => `${D}.${e}`, A = `${D}.untouched`, j = 7, se = 12;
function ce(e) {
	let t = s(e);
	return Array.from({ length: 2 * se }, (e, n) => n < t.scale.length ? [t.scale[n], t.offset[n]] : [1, 0]).flat();
}
var le = (e) => Array.from({ length: 4 * j }, (t, n) => n < 25 ? e.zones[n] : -1);
function M(e) {
	return {
		[k("size")]: e.size,
		[k("zones")]: le(e),
		[k("active")]: +!a(e),
		[k("rzscale")]: s(e).rzscale,
		[k("zoneMap")]: ce(e)
	};
}
var ue = (e) => e === -1 || typeof e == "number" && e >= 0 && e <= 1, de = (e) => i(e) ? e : r.size;
function fe(e) {
	return Array.isArray(e) && e.length === 4 * j && e.every(ue) ? e.slice(0, 25) : [...r.zones];
}
function N(e) {
	return {
		size: de(e[k("size")]),
		zones: fe(e[k("zones")])
	};
}
function pe(e) {
	if (e[k("size")] === void 0 && e[k("zones")] === void 0) return !0;
	let t = N(e);
	return e["zones.lab.untouched"] === !0 && t.size === r.size && t.zones.every((e) => e === -1);
}
function P(e, t) {
	return pe(e) ? {
		...r,
		size: t
	} : N(e);
}
var F = (e) => ({
	...M(e),
	[A]: void 0
}), I = () => ({
	...M(r),
	[A]: !0
});
function me(e, t) {
	let n = Math.max(1, Math.ceil(Math.max(e.width, e.height) / t)), r = Math.max(1, Math.floor(e.width / n)), i = Math.max(1, Math.floor(e.height / n)), a = new Float32Array(r * i), o = n * n;
	for (let t = 0; t < i; t++) for (let i = 0; i < r; i++) {
		let s = 0, c = 0, l = 0;
		for (let r = 0; r < n; r++) {
			let a = (t * n + r) * e.width;
			for (let t = 0; t < n; t++) {
				let r = 4 * (a + i * n + t);
				s += e.data[r], c += e.data[r + 1], l += e.data[r + 2];
			}
		}
		a[t * r + i] = y(s / o, c / o, l / o);
	}
	return {
		L: a,
		width: r,
		height: i
	};
}
function he(e, t) {
	return 20 * e / Math.max(1, t);
}
function ge(e) {
	let t = Math.max(1, Math.ceil(3 * e)), n = new Float32Array(2 * t + 1), r = 0;
	for (let i = -t; i <= t; i++) {
		let a = Math.exp(-(i * i) / (2 * e * e));
		n[i + t] = a, r += a;
	}
	return n.map((e) => e / r);
}
function L(e, t, n, r) {
	if (!(r > .05)) return e.map((e) => Math.min(100, Math.max(0, e)));
	let i = ge(r), a = (i.length - 1) / 2, o = new Float32Array(e.length);
	for (let r = 0; r < n; r++) {
		let n = r * t;
		for (let r = 0; r < t; r++) {
			let s = 0;
			for (let o = -a; o <= a; o++) s += i[o + a] * e[n + Math.min(t - 1, Math.max(0, r + o))];
			o[n + r] = s;
		}
	}
	let s = new Float32Array(e.length);
	for (let e = 0; e < n; e++) for (let r = 0; r < t; r++) {
		let c = 0;
		for (let s = -a; s <= a; s++) c += i[s + a] * o[Math.min(n - 1, Math.max(0, e + s)) * t + r];
		s[e * t + r] = Math.min(100, Math.max(0, c));
	}
	return s;
}
function R(e, t) {
	let n = t - 2;
	return Uint8Array.from(e, (e) => {
		let r = Math.fround(Math.fround(e * (t - 1)) / 100);
		return Math.trunc(r > 0 ? r < n ? r : n : 0);
	});
}
function _e(e, t, n) {
	let r = new Uint8ClampedArray(e.length * 4);
	return e.forEach((e, i) => {
		let a = Math.trunc(255 * Math.min(1, Math.max(0, 1 / (t - 1) * e))), o = e === n;
		r[4 * i] = o ? 255 : a, r[4 * i + 1] = o ? 255 : a, r[4 * i + 2] = o ? 0 : a, r[4 * i + 3] = 255;
	}), r;
}
function ve(e, t) {
	return e.map((e) => u(t, e));
}
//#endregion
//#region src/rt.ts
var z, B;
function ye(e) {
	B = e, z = e.react;
}
var be = {
	encoding: "linear",
	primaries: "rec709"
}, xe = `${D}.`;
function V(e) {
	if (!e.photoId) return null;
	let t = {};
	for (let n of Object.keys(e.paramBag)) n.startsWith(xe) || (t[n] = e.paramBag[n]);
	return {
		photoId: e.photoId,
		params: e.previewParams ?? e.params,
		bag: t
	};
}
function H(e, t) {
	if (e.photoId !== t.photoId || e.params !== t.params) return !1;
	let n = Object.keys(e.bag);
	return n.length === Object.keys(t.bag).length && n.every((n) => Object.hasOwn(t.bag, n) && e.bag[n] === t.bag[n]);
}
var U = (e, t) => Math.max(e, t);
function Se(e, t, n) {
	let r = me(t, 320);
	return {
		photoId: e,
		frame: r,
		sigma: he(U(r.width, r.height), n)
	};
}
function Ce(e, t) {
	let n = e.sourceSize;
	return U(n.fullWidth, n.fullHeight) || U(n.width, n.height) || U(t.width, t.height);
}
function we(e) {
	let t = e.throttleMs ?? 150, n = !1, r = !1, i = !1, a = null, o = -Infinity, s = null, c = e.develop.getState(), l = !1, u = (t, n) => {
		s = n, e.publish(t);
	}, d = (e) => {
		let t = V(e), n = V(c);
		return e.paramBag !== c.paramBag && !!t && !!n && H(t, n);
	}, f = () => {
		a = null;
		let t = e.develop.getState(), d = V(t);
		if (n || !d || !l && s && H(s, d)) return;
		l = !1, c = t;
		let f = d.photoId, m = () => !n && e.develop.getState().photoId === f;
		r = !0, o = Date.now(), e.capture(f, d.params).then((t) => {
			m() && u(t ? Se(f, t, Ce(e.develop.getState(), t)) : null, d);
		}).catch((e) => {
			console.warn("[zones] preview capture failed:", e), m() && u(null, null);
		}).finally(() => {
			r = !1, i && !n && (i = !1, p());
		});
	}, p = () => {
		n || (r ? i = !0 : a === null && (a = setTimeout(f, Math.max(0, t - (Date.now() - o)))));
	}, m = e.develop.subscribe((e, t) => {
		e.photoId !== t.photoId && !e.photoId ? (i = !1, a !== null && (clearTimeout(a), a = null), u(null, null)) : e.photoId && (e.histogram !== t.histogram || e.photoId !== t.photoId) && (d(e) || (l = !0), c = e, p());
	});
	return p(), () => {
		n = !0, m(), a !== null && clearTimeout(a), a = null;
	};
}
function Te(e, t) {
	let n = B.develop.renderPhotoFloatFrame;
	return n ? n(e, t, {
		paramBag: I(),
		space: be,
		point: "pre-output"
	}) : Promise.resolve(null);
}
var Ee = null, W = /* @__PURE__ */ new Set();
function De(e) {
	Ee = e;
	for (let e of W) e();
}
var Oe = 0, G = null;
function ke() {
	return z.useEffect(() => (Oe++ === 0 && (G = we({
		develop: B.stores.useDevelopStore,
		capture: Te,
		publish: De
	})), () => {
		--Oe > 0 || (G?.(), G = null, De(null));
	}), []), z.useSyncExternalStore((e) => (W.add(e), () => void W.delete(e)), () => Ee);
}
//#endregion
//#region src/reading.ts
var Ae = 1e4, je = [
	[10, "X"],
	[9, "IX"],
	[5, "V"],
	[4, "IV"],
	[1, "I"]
];
function Me(e) {
	if (e <= 0) return "0";
	let t = e, n = "";
	for (let [e, r] of je) for (; t >= e;) n += r, t -= e;
	return n;
}
function K(e, t) {
	let n = e - 2, r = t * (e - 1) / 100;
	if (!(r >= 0)) return {
		zone: 0,
		tenth: null,
		beyond: -1
	};
	if (r >= n + 1) return {
		zone: n,
		tenth: null,
		beyond: 1
	};
	let i = Math.min(Math.floor(r), n);
	return {
		zone: i,
		tenth: Math.min(9, Math.floor((r - i) * 10)),
		beyond: 0
	};
}
function Ne(e) {
	let t = Me(e.zone);
	return e.beyond < 0 ? `◀ ${t}` : e.beyond > 0 ? `${t} ▶` : `${t}.${e.tenth}`;
}
function Pe(e, t, n) {
	let r = e.size, i = o(e);
	return [t <= 0 ? -1e4 : n ? 100 * t / (r - 1) : 100 * i[t], t >= r - 2 ? Ae : n ? 100 * (t + 1) / (r - 1) : 100 * i[t + 1]];
}
//#endregion
//#region src/settings.tsx
var Fe = "startSize", Ie = "How many zones Zones starts with on a photo or mask you haven't used it on. Photos and masks you have used it on keep the zones they have.";
function q() {
	let e = B.settings.get(Fe, 10);
	return i(e) ? e : 10;
}
function J() {
	let [e, t] = z.useState(q);
	return z.useEffect(() => B.settings.onChange(() => t(q())), []), e;
}
function Le() {
	let { Slider: e } = B.components, r = B.i18n.useT();
	return /* @__PURE__ */ z.createElement(e, {
		label: r("Zones to start with"),
		title: r(Ie),
		value: t(J()),
		min: t(4),
		max: t(24),
		step: 1,
		defaultValue: t(10),
		onChange: (e) => B.settings.set(Fe, n(e))
	});
}
var Re = {
	title: "Zones",
	fields: [],
	component: Le,
	keywords: [
		"zones to start with",
		"number of zones",
		"default",
		"zone system"
	]
}, ze = null, Y = /* @__PURE__ */ new Set();
function X(e) {
	ze = e;
	for (let e of Y) e();
}
function Be() {
	return z.useSyncExternalStore((e) => (Y.add(e), () => void Y.delete(e)), () => ze);
}
function Ve(e, t, n) {
	if (t.w <= 0 || t.h <= 0) return null;
	let r = (n.x - t.x) / t.w, i = (n.y - t.y) / t.h;
	if (!(r >= 0 && r < 1 && i >= 0 && i < 1)) return null;
	let { L: a, width: o, height: s } = e.frame;
	return a[Math.floor(i * s) * o + Math.floor(r * o)];
}
function He({ at: e, L: t }) {
	let n = B.i18n.useT(), r = B.ui.tokens, i = P(B.stores.useDevelopStore((e) => e.paramBag), J()), a = Ne(K(i.size, t)), o = Ne(K(i.size, u(s(i), t))), c = a === o ? a : `${a} → ${o}`;
	return /* @__PURE__ */ z.createElement("div", {
		"data-testid": "zones-reading",
		style: {
			position: "absolute",
			left: e.x + 14,
			top: e.y + 14,
			padding: "1px 5px",
			borderRadius: 3,
			background: r.surface1,
			color: r.textPrimary,
			border: `1px solid ${r.borderSubtle}`,
			boxShadow: r.shadowOverlay,
			pointerEvents: "none",
			whiteSpace: "nowrap"
		}
	}, /* @__PURE__ */ z.createElement(B.ui.Text, { size: "xs" }, n("Zone {reading}", { reading: c })));
}
function Ue(e) {
	let t = ke(), { imageRect: n } = B.develop.useDevelopOverlay(), r = Be();
	return z.useEffect(() => () => X(null), []), /* @__PURE__ */ z.createElement("div", {
		style: {
			position: "absolute",
			inset: 0,
			cursor: B.cursors.resolve("crosshair")
		},
		onPointerMove: (e) => {
			let r = B.develop.framePoint(e.currentTarget, e.clientX, e.clientY), i = t && n ? Ve(t, n, r) : null;
			X(i === null ? null : {
				at: r,
				L: i
			});
		},
		onPointerLeave: () => X(null)
	}, r ? /* @__PURE__ */ z.createElement(He, r) : null);
}
var We = {
	overlay: Ue,
	zoomable: !0
};
//#endregion
//#region src/stage.ts
function Z(e) {
	let t = e.toPrecision(10);
	return t.includes("e") ? e.toFixed(12) : t;
}
function Ge(e) {
	return `mat3(${[
		0,
		3,
		6,
		1,
		4,
		7,
		2,
		5,
		8
	].map((t) => Z(e[t])).join(", ")})`;
}
var Ke = Z(h), qe = Z(_), Je = Z(g), Ye = `vec3(${d.map(Z).join(", ")})`, Xe = `
vec3 zsDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
vec3 zsEncode(vec3 x) {
  vec3 a = abs(x);
  return sign(x) * mix(a * 12.92, 1.055 * pow(a, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, a));
}
float zsF(float t) {
  return t > ${Ke} ? pow(t, 1.0 / 3.0) : (${Je} * t + 16.0) / 116.0;
}
float zsFInv(float f) {
  return f > ${qe} ? f * f * f : (116.0 * f - 16.0) / ${Je};
}
vec3 zsLab(vec3 rgb) {
  const mat3 toXyz = ${Ge(f)};
  vec3 r = (toXyz * rgb) / ${Ye};
  vec3 f = vec3(zsF(r.x), zsF(r.y), zsF(r.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 zsRgb(vec3 lab) {
  const mat3 toRgb = ${Ge(m)};
  float fy = (lab.x + 16.0) / 116.0;
  float fx = lab.y / 500.0 + fy;
  float fz = fy - lab.z / 200.0;
  return toRgb * (vec3(zsFInv(fx), zsFInv(fy), zsFInv(fz)) * ${Ye});
}
`, Ze = "\n{\n  if (active != 0) {\n    vec3 zsPix = zsLab(zsDecode(c));\n    float zsTop = float(clamp(size, 4, 24) - 2);\n    float zsV = zsPix.x * rzscale;\n    int zsZone = int(zsV > 0.0 ? (zsV < zsTop ? zsV : zsTop) : 0.0);\n    vec4 zsRow = zoneMap[zsZone / 2];\n    vec2 zsLine = (zsZone & 1) == 0 ? zsRow.xy : zsRow.zw;\n    float zsGain = (zsZone > 0 ? zsLine.y / zsPix.x : 0.0) + zsLine.x;\n    c = zsEncode(zsRgb(zsPix * zsGain));\n  }\n}\n", Qe = {
	size: {
		glslType: "int",
		range: {
			min: 4,
			max: 24,
			step: 1
		},
		display: { offset: t(0) }
	},
	active: {
		glslType: "int",
		range: {
			min: 0,
			max: 1,
			step: 1
		}
	},
	rzscale: {
		glslType: "float",
		range: {
			min: 0,
			max: 1
		}
	}
}, $e = [
	"active",
	"rzscale",
	"zoneMap"
], et = {
	size: "zones",
	zones: "zone borders",
	active: "active",
	rzscale: "zone scale",
	zoneMap: "zone lines"
};
function tt() {
	let e = M(r);
	return O.map((t) => {
		let n = e[k(t)], r = et[t], i = $e.includes(t), a = Qe[t];
		return a ? {
			key: t,
			...a,
			default: n,
			label: r,
			...i && { computed: i }
		} : {
			key: t,
			glslType: "vec4",
			length: t === "zones" ? j : se,
			default: n,
			label: r,
			...i && { computed: i }
		};
	});
}
function nt() {
	return {
		id: D,
		name: "Zones",
		phase: "display-adjust",
		priority: 99,
		space: { encoding: "perceptual" },
		glsl: Ze,
		helpers: Xe,
		uniforms: tt(),
		dataKeys: [{
			key: A,
			glslType: "bool",
			default: !0,
			label: "untouched"
		}],
		presetScope: "global",
		mask: { maskable: !0 },
		computeUniforms: ({ paramBag: e }) => {
			let t = M(N(e));
			return Object.fromEntries($e.map((e) => [e, t[k(e)]]));
		},
		dormantWhen: { active: 0 },
		after: ["tone-levels.levels"]
	};
}
//#endregion
//#region src/view.ts
var Q = `${E}.view`, rt = `${Q}.band`, it = {
	colour: [
		1,
		1,
		0
	],
	amount: .6
}, at = `
vec3 zvDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
float zvLightness(vec3 rgb) {
  float t = dot(vec3(${f.slice(3, 6).map(Z).join(", ")}), rgb);
  return 116.0 * (t > ${Z(h)} ? pow(t, 1.0 / 3.0) : (${Z(g)} * t + 16.0) / 116.0) - 16.0;
}
`, ot = `
{
  if (band.z > 0.5) {
    float zvL = zvLightness(zvDecode(c));
    if (zvL >= band.x && zvL < band.y) c = mix(c, vec3(${it.colour.map(Z).join(", ")}), ${Z(it.amount)});
  }
}
`;
function st() {
	return {
		id: Q,
		name: "Zones highlight",
		phase: "display-adjust",
		priority: 99,
		after: [D],
		space: { encoding: "perceptual" },
		viewOnly: !0,
		presetScope: "per-image",
		glsl: ot,
		helpers: at,
		uniforms: [{
			key: "band",
			glslType: "vec4",
			default: [
				0,
				0,
				0,
				0
			]
		}]
	};
}
function ct(e, t, n) {
	B.develop.setViewValues(t === null ? null : { [rt]: [
		...Pe(e, t, n),
		1,
		0
	] });
}
var lt = .3, ut = .01, dt = .05, ft = {
	ArrowRight: 1,
	ArrowUp: 1,
	ArrowLeft: -1,
	ArrowDown: -1
}, pt = (e) => `L* ${Math.round(e * 100)}`, mt = [
	"Lightness zones",
	"Scroll to change the number of zones",
	"Click a border to place a marker, then drag it",
	"Right-click a marker to remove it",
	"Arrow keys nudge a focused marker, Shift for a bigger step; Delete removes it",
	"Hover a zone to light it up on the photo"
], ht = (e) => {
	let t = Math.round(255 * Math.min(1, Math.max(0, e)));
	return `rgb(${t}, ${t}, ${t})`;
};
function gt(e, t, n) {
	let r = o(n);
	e.clearRect(0, 0, t, 30);
	let i = 1 / (n.size - 2), a = 30 * lt;
	for (let o = 0; o < n.size - 1; o++) e.fillStyle = ht(i * o), e.fillRect(t * o / (n.size - 1), 0, t / (n.size - 1) + .5, a), e.fillRect(t * r[o], a, t * (r[o + 1] - r[o]) + .5, 21);
}
function _t({ params: e, onHover: t }) {
	let { useEffect: n, useRef: r, useState: i } = z, a = B.i18n.useT(), [s, c] = i(252), l = r(null);
	return n(() => {
		let e = l.current;
		if (!e || typeof ResizeObserver > "u") return;
		let t = new ResizeObserver((e) => {
			let t = Math.round(e[0].contentRect.width);
			t > 40 && c(t);
		});
		return t.observe(e), () => t.disconnect();
	}, []), n(() => {
		let t = l.current;
		if (!t) return;
		let n = window.devicePixelRatio || 1;
		t.width = Math.round(s * n), t.height = Math.round(30 * n);
		let r = t.getContext("2d");
		r && (r.setTransform(n, 0, 0, n, 0, 0), gt(r, s, e));
	}), /* @__PURE__ */ z.createElement("canvas", {
		ref: l,
		"aria-label": a("Zones drawn"),
		style: {
			display: "block",
			width: "100%",
			height: 30
		},
		onPointerMove: (n) => {
			let r = B.develop.framePoint(n.currentTarget, n.clientX, n.clientY), i = Math.min(1, Math.max(0, r.x / s)), a = r.y < 30 * lt;
			t({
				zone: oe(o(e), e.size, i, a, -1),
				upper: a
			});
		},
		onPointerLeave: () => t(null)
	});
}
function vt(e) {
	let { useRef: t } = z, { MarkerStrip: n } = B.components, { params: r, onHover: i } = e, a = B.develop.useParamScope(), s = B.i18n.useT(), c = t(a);
	c.current = a;
	let l = t({
		placed: !1,
		moved: !1,
		border: 0
	}), u = o(r).slice(1, r.size - 1), d = () => P(c.current.getParams(), q()), f = (e) => c.current.setParams(F(e)), p = (e, t) => c.current.commit(`Zones ${e}`, t === void 0 ? void 0 : { detail: t }), m = (e) => `Border ${e} at ${pt(o(d())[e])}`, h = (e) => {
		let t = d(), n = re(t, e);
		if (!n) return;
		let r = x(o(t), t.size, e);
		f(n), p("remove border", `Border ${r} removed`);
	};
	return /* @__PURE__ */ z.createElement(n, {
		label: s("Lightness zones"),
		handleLabels: u.map((e, t) => s("Border {number}", { number: t + 1 })),
		formatValue: pt,
		values: u,
		min: 0,
		max: 1,
		keyStep: ut,
		pressMoves: !1,
		revealOnHover: !0,
		ownKeys: "Delete Backspace",
		title: mt.map((e) => s(e)).join("\n"),
		backdrop: /* @__PURE__ */ z.createElement(_t, {
			params: r,
			onHover: i
		}),
		pick: (e) => {
			let t = ee(r, e);
			return t === null ? null : t - 1;
		},
		handleShown: (e) => r.zones[e + 1] !== -1,
		onGrab: (e) => {
			let t = d(), n = te(t, e + 1);
			l.current = {
				placed: n !== t,
				moved: !1,
				border: e + 1
			}, n !== t && f(n);
		},
		onChange: (e, t) => {
			if (t === "span") return;
			let n = d(), r = w(n, t + 1, e[t]);
			r !== n && (f(r), l.current.moved = !0);
		},
		onCommit: () => {
			let { placed: e, moved: t, border: n } = l.current;
			l.current = {
				placed: !1,
				moved: !1,
				border: 0
			}, t ? p("move border", m(n)) : e && p("place border", m(n));
		},
		onHandleKeyDown: (e, t) => {
			let n = ft[t.key];
			if (n !== void 0) {
				t.preventDefault();
				let r = d(), i = ne(r, e + 1, n * (t.shiftKey ? dt : ut));
				if (i === r) return;
				f(i), p("move border", m(e + 1));
			} else (t.key === "Delete" || t.key === "Backspace") && (t.preventDefault(), h(o(d())[e + 1]));
		},
		onContextMenu: (e, t) => {
			t.preventDefault(), h(e);
		},
		onWheel: (e) => {
			if (e.deltaY === 0) return;
			e.preventDefault();
			let t = d(), n = ie(t, e.deltaY < 0 ? 1 : -1);
			n.size !== t.size && (f(n), p("number of zones"));
		}
	});
}
//#endregion
//#region src/ZonePreview.tsx
var yt = 220;
function bt(e) {
	let { useEffect: t, useMemo: n, useRef: r } = z, { params: i, zone: a, output: o } = e, c = B.i18n.useT(), l = ke(), u = r(null), d = i.zones.join(","), f = n(() => {
		if (!l) return null;
		let { L: e, width: t, height: n } = l.frame;
		return R(L(e, t, n, l.sigma), i.size);
	}, [l, i.size]), p = n(() => {
		if (!l) return null;
		let { L: e, width: t, height: n } = l.frame;
		return R(L(ve(e, s(i)), t, n, l.sigma), i.size);
	}, [
		l,
		i.size,
		d
	]), m = o ? p : f;
	return t(() => {
		let e = u.current;
		if (!e || !l || !m) return;
		let { width: t, height: n } = l.frame;
		e.width = t, e.height = n;
		let r = e.getContext("2d");
		r && r.putImageData(new ImageData(_e(m, i.size, a), t, n), 0, 0);
	}), l ? /* @__PURE__ */ z.createElement("canvas", {
		ref: u,
		"aria-label": c("Zone preview"),
		"data-zones": o ? "output" : "input",
		"data-zone": String(a),
		width: l.frame.width,
		height: l.frame.height,
		style: {
			display: "block",
			margin: "0 auto",
			maxWidth: "100%",
			maxHeight: yt,
			border: `1px solid ${B.ui.tokens.borderSubtle}`
		}
	}) : /* @__PURE__ */ z.createElement("div", { style: {
		padding: "24px 0",
		textAlign: "center"
	} }, /* @__PURE__ */ z.createElement(B.ui.Text, { tone: "muted" }, c("The zones appear here once the photo has rendered.")));
}
//#endregion
//#region src/Panel.tsx
var xt = "Point at the photo to read the zone under the pointer and light that zone up. Esc ends it.";
function St() {
	let { useEffect: e, useRef: r, useState: i } = z, { Slider: a } = B.components, { Button: o, Stack: s } = B.ui, c = B.develop.useParamScope(), l = B.i18n.useT(), u = J(), d = P(c.getParams(), u), [f, p] = i(null), [m, h] = i(!1), g = B.develop.useCanvasToolHeld(), _ = Be(), v = c.maskId === null, y = r(g);
	y.current = g;
	let b = (e) => {
		p(e), e && h(e.upper);
	}, x = v && g && _ ? K(d.size, _.L).zone : null, S = v ? f ? {
		zone: f.zone,
		output: f.upper
	} : x === null ? null : {
		zone: x,
		output: !1
	} : null, C = d.zones.join(",");
	return e(() => {
		v && ct(P(c.getParams(), u), S ? S.zone : null, S ? S.output : !1);
	}, [
		v,
		S?.zone,
		S?.output,
		d.size,
		C
	]), e(() => () => {
		v && (B.develop.setViewValues(null), y.current && B.develop.setCanvasTool(null));
	}, [v]), /* @__PURE__ */ z.createElement(s, {
		gap: 6,
		style: v ? { padding: 12 } : void 0
	}, v ? /* @__PURE__ */ z.createElement(bt, {
		params: d,
		zone: S ? S.zone : -1,
		output: x !== null && !f ? !1 : m
	}) : null, /* @__PURE__ */ z.createElement(vt, {
		params: d,
		onHover: b
	}), /* @__PURE__ */ z.createElement(a, {
		label: l("Zones"),
		value: t(d.size),
		min: t(4),
		max: t(24),
		step: 1,
		defaultValue: t(u),
		onChange: (e) => c.setParams(F(ae(P(c.getParams(), q()), n(e)))),
		onCommit: () => c.commit("Zones number of zones")
	}), v ? /* @__PURE__ */ z.createElement(o, {
		size: "sm",
		active: g,
		title: l(xt),
		onClick: () => B.develop.setCanvasTool(g ? null : We)
	}, l("Read on image")) : null);
}
//#endregion
//#region src/index.tsx
var Ct = `${E}.panel`, $ = null;
function wt() {
	let e = B.stores.useDevelopStore.getState();
	e.setDynParams(I()), e.commitEdit("Zones reset", { detail: "All settings" });
}
function Tt(e) {
	ye(e), $ = e, e.registerProcessingStage(nt()), e.registerProcessingStage(st()), e.registerSettings(Re), e.registerPanel({
		id: Ct,
		title: "Zones",
		component: St,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: wt,
		mask: {
			component: St,
			owns: [...O.map(k), A]
		}
	});
}
function Et() {
	let e = $;
	if (e) {
		$ = null;
		for (let t of [D, Q]) try {
			e.unregisterProcessingStage(t);
		} catch (e) {
			console.warn("[zones] deactivate failed:", e);
		}
	}
}
//#endregion
export { Ct as PANEL_ID, Tt as activate, Et as deactivate };

//# sourceMappingURL=index.js.map