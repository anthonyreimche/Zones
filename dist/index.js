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
function ne(e, t, n) {
	if (S(e, t)) return e;
	let r = o(e), i = b(n);
	return i > r[t - 1] && i < r[t + 1] ? i === e.zones[t] ? e : C(e, t, i) : e;
}
function re(e, t, n) {
	return S(e, t) ? e : ne(e, t, o(e)[t] + n);
}
function ie(e, t) {
	let n = x(o(e), e.size, t);
	return S(e, n) || e.zones[n] === -1 ? null : C(e, n, -1);
}
var w = (e) => Math.min(24, Math.max(4, e));
function ae(e, t) {
	let n = [...e.zones];
	return n[w(e.size)] = -1, {
		size: w(e.size + t),
		zones: n
	};
}
function oe(e, t) {
	let n = w(Math.round(t)), r = e;
	for (; r.size !== n;) r = ae(r, Math.sign(n - r.size));
	return r;
}
function se(e, t, n, r, i) {
	if (r) return Math.trunc(n / (1 / (t - 1)));
	for (let r = 0; r < t - 1; r++) if (n >= e[r] && n < e[r + 1]) return r;
	return i;
}
//#endregion
//#region src/params.ts
var T = "zones", E = `${T}.lab`, D = ["size", "zones"], O = [
	"active",
	"rzscale",
	"zoneMap"
], ce = [...D, ...O], k = (e) => `${E}.${e}`, A = `${E}.untouched`, j = 7, M = 12;
function le(e) {
	let t = s(e);
	return Array.from({ length: 2 * M }, (e, n) => n < t.scale.length ? [t.scale[n], t.offset[n]] : [1, 0]).flat();
}
var ue = (e) => Array.from({ length: 4 * j }, (t, n) => n < 25 ? e.zones[n] : -1), N = (e) => ({
	[k("size")]: e.size,
	[k("zones")]: ue(e)
});
function de(e) {
	return {
		...N(e),
		[k("active")]: +!a(e),
		[k("rzscale")]: s(e).rzscale,
		[k("zoneMap")]: le(e)
	};
}
var fe = (e) => e === -1 || typeof e == "number" && e >= 0 && e <= 1, pe = (e) => i(e) ? e : r.size;
function me(e) {
	return Array.isArray(e) && e.length === 4 * j && e.every(fe) ? e.slice(0, 25) : [...r.zones];
}
function P(e) {
	return {
		size: pe(e[k("size")]),
		zones: me(e[k("zones")])
	};
}
function he(e) {
	if (e[k("size")] === void 0 && e[k("zones")] === void 0) return !0;
	let t = P(e);
	return e["zones.lab.untouched"] === !0 && t.size === r.size && t.zones.every((e) => e === -1);
}
function F(e, t) {
	return he(e) ? {
		...r,
		size: t
	} : P(e);
}
var I = (e) => ({
	...N(e),
	[A]: void 0
}), ge = () => ({
	...N(r),
	[A]: !0
});
function _e(e, t) {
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
function ve(e, t) {
	return 20 * e / Math.max(1, t);
}
function ye(e) {
	let t = Math.max(1, Math.ceil(3 * e)), n = new Float32Array(2 * t + 1), r = 0;
	for (let i = -t; i <= t; i++) {
		let a = Math.exp(-(i * i) / (2 * e * e));
		n[i + t] = a, r += a;
	}
	return n.map((e) => e / r);
}
function be(e, t, n, r) {
	if (!(r > .05)) return e.map((e) => Math.min(100, Math.max(0, e)));
	let i = ye(r), a = (i.length - 1) / 2, o = new Float32Array(e.length);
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
function xe(e, t) {
	let n = t - 2;
	return Uint8Array.from(e, (e) => {
		let r = Math.fround(Math.fround(e * (t - 1)) / 100);
		return Math.trunc(r > 0 ? r < n ? r : n : 0);
	});
}
function Se(e, t, n) {
	let r = new Uint8ClampedArray(e.length * 4);
	return e.forEach((e, i) => {
		let a = Math.trunc(255 * Math.min(1, Math.max(0, 1 / (t - 1) * e))), o = e === n;
		r[4 * i] = o ? 255 : a, r[4 * i + 1] = o ? 255 : a, r[4 * i + 2] = o ? 0 : a, r[4 * i + 3] = 255;
	}), r;
}
function Ce(e, t) {
	return e.map((e) => u(t, e));
}
//#endregion
//#region src/rt.ts
var L, R;
function we(e) {
	R = e, L = e.react;
}
var Te = {
	encoding: "linear",
	primaries: "rec709"
}, Ee = `${E}.`;
function z(e) {
	if (!e.photoId) return null;
	let t = {};
	for (let n of Object.keys(e.paramBag)) n.startsWith(Ee) || (t[n] = e.paramBag[n]);
	return {
		photoId: e.photoId,
		params: e.previewParams ?? e.params,
		bag: t
	};
}
function De(e, t) {
	if (e.photoId !== t.photoId || e.params !== t.params) return !1;
	let n = Object.keys(e.bag);
	return n.length === Object.keys(t.bag).length && n.every((n) => Object.hasOwn(t.bag, n) && e.bag[n] === t.bag[n]);
}
var B = (e, t) => Math.max(e, t);
function Oe(e, t, n) {
	let r = _e(t, 320);
	return {
		photoId: e,
		frame: r,
		sigma: ve(B(r.width, r.height), n)
	};
}
function ke(e, t) {
	let n = e.sourceSize;
	return B(n.fullWidth, n.fullHeight) || B(n.width, n.height) || B(t.width, t.height);
}
function Ae(e) {
	let t = e.throttleMs ?? 150, n = !1, r = !1, i = !1, a = null, o = -Infinity, s = null, c = e.develop.getState(), l = !1, u = (t, n) => {
		s = n, e.publish(t);
	}, d = (e) => {
		let t = z(e), n = z(c);
		return e.paramBag !== c.paramBag && !!t && !!n && De(t, n);
	}, f = () => {
		a = null;
		let t = e.develop.getState(), d = z(t);
		if (n || !d || !l && s && De(s, d)) return;
		l = !1, c = t;
		let f = d.photoId, m = () => !n && e.develop.getState().photoId === f;
		r = !0, o = Date.now(), e.capture(f, d.params).then((t) => {
			m() && u(t ? Oe(f, t, ke(e.develop.getState(), t)) : null, d);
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
function je(e, t) {
	let n = R.develop.renderPhotoFloatFrame;
	return n ? n(e, t, {
		paramBag: ge(),
		space: Te,
		point: "pre-output"
	}) : Promise.resolve(null);
}
var V = null, H = /* @__PURE__ */ new Set();
function U(e) {
	V = e;
	for (let e of H) e();
}
var W = 0, G = null;
function Me() {
	return L.useEffect(() => (W++ === 0 && (G = Ae({
		develop: R.stores.useDevelopStore,
		capture: je,
		publish: U
	})), () => {
		--W > 0 || (G?.(), G = null, U(null));
	}), []), L.useSyncExternalStore((e) => (H.add(e), () => void H.delete(e)), () => V);
}
//#endregion
//#region src/reading.ts
var Ne = 1e4, Pe = [
	[10, "X"],
	[9, "IX"],
	[5, "V"],
	[4, "IV"],
	[1, "I"]
];
function Fe(e) {
	if (e <= 0) return "0";
	let t = e, n = "";
	for (let [e, r] of Pe) for (; t >= e;) n += r, t -= e;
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
function Ie(e) {
	let t = Fe(e.zone);
	return e.beyond < 0 ? `◀ ${t}` : e.beyond > 0 ? `${t} ▶` : `${t}.${e.tenth}`;
}
function Le(e, t, n) {
	let r = e.size, i = o(e);
	return [t <= 0 ? -1e4 : n ? 100 * t / (r - 1) : 100 * i[t], t >= r - 2 ? Ne : n ? 100 * (t + 1) / (r - 1) : 100 * i[t + 1]];
}
//#endregion
//#region src/settings.tsx
var Re = "startSize", ze = "How many zones Zones starts with on a photo or mask you haven't used it on. Photos and masks you have used it on keep the zones they have.";
function q() {
	let e = R.settings.get(Re, 10);
	return i(e) ? e : 10;
}
function J() {
	let [e, t] = L.useState(q);
	return L.useEffect(() => R.settings.onChange(() => t(q())), []), e;
}
function Be() {
	let { Slider: e } = R.components, r = R.i18n.useT();
	return /* @__PURE__ */ L.createElement(e, {
		label: r("Zones to start with"),
		title: r(ze),
		value: t(J()),
		min: t(4),
		max: t(24),
		step: 1,
		defaultValue: t(10),
		onChange: (e) => R.settings.set(Re, n(e))
	});
}
var Ve = {
	title: "Zones",
	fields: [],
	component: Be,
	keywords: [
		"zones to start with",
		"number of zones",
		"default",
		"zone system"
	]
}, He = null, Y = /* @__PURE__ */ new Set();
function X(e) {
	He = e;
	for (let e of Y) e();
}
function Ue() {
	return L.useSyncExternalStore((e) => (Y.add(e), () => void Y.delete(e)), () => He);
}
function We(e, t, n) {
	if (t.w <= 0 || t.h <= 0) return null;
	let r = (n.x - t.x) / t.w, i = (n.y - t.y) / t.h;
	if (!(r >= 0 && r < 1 && i >= 0 && i < 1)) return null;
	let { L: a, width: o, height: s } = e.frame;
	return a[Math.floor(i * s) * o + Math.floor(r * o)];
}
function Ge({ at: e, L: t }) {
	let n = R.i18n.useT(), r = R.ui.tokens, i = F(R.stores.useDevelopStore((e) => e.paramBag), J()), a = Ie(K(i.size, t)), o = Ie(K(i.size, u(s(i), t))), c = a === o ? a : `${a} → ${o}`;
	return /* @__PURE__ */ L.createElement("div", {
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
	}, /* @__PURE__ */ L.createElement(R.ui.Text, { size: "xs" }, n("Zone {reading}", { reading: c })));
}
function Ke(e) {
	let t = Me(), { imageRect: n } = R.develop.useDevelopOverlay(), r = Ue();
	return L.useEffect(() => () => X(null), []), /* @__PURE__ */ L.createElement("div", {
		style: {
			position: "absolute",
			inset: 0,
			cursor: R.cursors.resolve("crosshair")
		},
		onPointerMove: (e) => {
			let r = R.develop.framePoint(e.currentTarget, e.clientX, e.clientY), i = t && n ? We(t, n, r) : null;
			X(i === null ? null : {
				at: r,
				L: i
			});
		},
		onPointerLeave: () => X(null)
	}, r ? /* @__PURE__ */ L.createElement(Ge, r) : null);
}
var qe = {
	overlay: Ke,
	zoomable: !0
};
//#endregion
//#region src/stage.ts
function Z(e) {
	let t = e.toPrecision(10);
	return t.includes("e") ? e.toFixed(12) : t;
}
function Je(e) {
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
var Ye = Z(h), Xe = Z(_), Ze = Z(g), Qe = `vec3(${d.map(Z).join(", ")})`, $e = `
vec3 zsDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
vec3 zsEncode(vec3 x) {
  vec3 a = abs(x);
  return sign(x) * mix(a * 12.92, 1.055 * pow(a, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, a));
}
float zsF(float t) {
  return t > ${Ye} ? pow(t, 1.0 / 3.0) : (${Ze} * t + 16.0) / 116.0;
}
float zsFInv(float f) {
  return f > ${Xe} ? f * f * f : (116.0 * f - 16.0) / ${Ze};
}
vec3 zsLab(vec3 rgb) {
  const mat3 toXyz = ${Je(f)};
  vec3 r = (toXyz * rgb) / ${Qe};
  vec3 f = vec3(zsF(r.x), zsF(r.y), zsF(r.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 zsRgb(vec3 lab) {
  const mat3 toRgb = ${Je(m)};
  float fy = (lab.x + 16.0) / 116.0;
  float fx = lab.y / 500.0 + fy;
  float fz = fy - lab.z / 200.0;
  return toRgb * (vec3(zsFInv(fx), zsFInv(fy), zsFInv(fz)) * ${Qe});
}
`, et = "\n{\n  if (active != 0) {\n    vec3 zsPix = zsLab(zsDecode(c));\n    float zsTop = float(clamp(size, 4, 24) - 2);\n    float zsV = zsPix.x * rzscale;\n    int zsZone = int(zsV > 0.0 ? (zsV < zsTop ? zsV : zsTop) : 0.0);\n    vec4 zsRow = zoneMap[zsZone / 2];\n    vec2 zsLine = (zsZone & 1) == 0 ? zsRow.xy : zsRow.zw;\n    float zsGain = (zsZone > 0 ? zsLine.y / zsPix.x : 0.0) + zsLine.x;\n    c = zsEncode(zsRgb(zsPix * zsGain));\n  }\n}\n", tt = {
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
}, nt = (e) => O.some((t) => t === e), rt = {
	size: "zones",
	zones: "zone borders",
	active: "active",
	rzscale: "zone scale",
	zoneMap: "zone lines"
};
function it() {
	let e = de(r);
	return ce.map((t) => {
		let n = e[k(t)], r = rt[t], i = nt(t), a = tt[t];
		return a ? {
			key: t,
			...a,
			default: n,
			label: r,
			...i && { derived: i }
		} : {
			key: t,
			glslType: "vec4",
			length: t === "zones" ? j : M,
			default: n,
			label: r,
			...i && { derived: i }
		};
	});
}
function at(e) {
	let t = de(P(Object.fromEntries(D.map((t) => [k(t), e[t]]))));
	return Object.fromEntries(O.map((e) => [e, t[k(e)]]));
}
function ot() {
	return {
		id: E,
		name: "Zones",
		phase: "display-adjust",
		priority: 99,
		space: { encoding: "perceptual" },
		glsl: et,
		helpers: $e,
		uniforms: it(),
		dataKeys: [{
			key: A,
			glslType: "bool",
			default: !0,
			label: "untouched"
		}],
		presetScope: "global",
		mask: { maskable: !0 },
		deriveUniforms: at,
		dormantWhen: { active: 0 },
		after: ["tone-levels.levels"]
	};
}
//#endregion
//#region src/view.ts
var Q = `${T}.view`, st = `${Q}.band`, ct = {
	colour: [
		1,
		1,
		0
	],
	amount: .6
}, lt = `
vec3 zvDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
float zvLightness(vec3 rgb) {
  float t = dot(vec3(${f.slice(3, 6).map(Z).join(", ")}), rgb);
  return 116.0 * (t > ${Z(h)} ? pow(t, 1.0 / 3.0) : (${Z(g)} * t + 16.0) / 116.0) - 16.0;
}
`, ut = `
{
  if (band.z > 0.5) {
    float zvL = zvLightness(zvDecode(c));
    if (zvL >= band.x && zvL < band.y) c = mix(c, vec3(${ct.colour.map(Z).join(", ")}), ${Z(ct.amount)});
  }
}
`;
function dt() {
	return {
		id: Q,
		name: "Zones highlight",
		phase: "display-adjust",
		priority: 99,
		after: [E],
		space: { encoding: "perceptual" },
		viewOnly: !0,
		presetScope: "per-image",
		glsl: ut,
		helpers: lt,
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
function ft(e, t, n) {
	R.develop.setViewValues(t === null ? null : { [st]: [
		...Le(e, t, n),
		1,
		0
	] });
}
var pt = .3, mt = .01, ht = .05, gt = {
	ArrowRight: 1,
	ArrowUp: 1,
	ArrowLeft: -1,
	ArrowDown: -1
}, _t = (e) => `L* ${Math.round(e * 100)}`, vt = [
	"Lightness zones",
	"Scroll to change the number of zones",
	"Click a border to place a marker, then drag it",
	"Right-click a marker to remove it",
	"Arrow keys nudge a focused marker, Shift for a bigger step; Delete removes it",
	"Hover a zone to light it up on the photo"
], yt = (e) => {
	let t = Math.round(255 * Math.min(1, Math.max(0, e)));
	return `rgb(${t}, ${t}, ${t})`;
};
function bt(e, t, n) {
	let r = o(n);
	e.clearRect(0, 0, t, 30);
	let i = 1 / (n.size - 2), a = 30 * pt;
	for (let o = 0; o < n.size - 1; o++) e.fillStyle = yt(i * o), e.fillRect(t * o / (n.size - 1), 0, t / (n.size - 1) + .5, a), e.fillRect(t * r[o], a, t * (r[o + 1] - r[o]) + .5, 21);
}
function xt({ params: e, onHover: t }) {
	let { useEffect: n, useRef: r, useState: i } = L, a = R.i18n.useT(), [s, c] = i(252), l = r(null);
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
		r && (r.setTransform(n, 0, 0, n, 0, 0), bt(r, s, e));
	}), /* @__PURE__ */ L.createElement("canvas", {
		ref: l,
		"aria-label": a("Zones drawn"),
		style: {
			display: "block",
			width: "100%",
			height: 30
		},
		onPointerMove: (n) => {
			let r = R.develop.framePoint(n.currentTarget, n.clientX, n.clientY), i = Math.min(1, Math.max(0, r.x / s)), a = r.y < 30 * pt;
			t({
				zone: se(o(e), e.size, i, a, -1),
				upper: a
			});
		},
		onPointerLeave: () => t(null)
	});
}
function St(e) {
	let { useRef: t } = L, { MarkerStrip: n } = R.components, { params: r, onHover: i } = e, a = R.develop.useParamScope(), s = R.i18n.useT(), c = t(a);
	c.current = a;
	let l = t({
		placed: !1,
		moved: !1,
		border: 0
	}), u = o(r).slice(1, r.size - 1), d = () => F(c.current.getParams(), q()), f = (e) => c.current.setParams(I(e)), p = (e, t) => c.current.commit(`Zones ${e}`, t === void 0 ? void 0 : { detail: t }), m = (e) => `Border ${e} at ${_t(o(d())[e])}`, h = (e) => {
		let t = d(), n = ie(t, e);
		if (!n) return;
		let r = x(o(t), t.size, e);
		f(n), p("remove border", `Border ${r} removed`);
	};
	return /* @__PURE__ */ L.createElement(n, {
		label: s("Lightness zones"),
		handleLabels: u.map((e, t) => s("Border {number}", { number: t + 1 })),
		formatValue: _t,
		values: u,
		min: 0,
		max: 1,
		keyStep: mt,
		pressMoves: !1,
		revealOnHover: !0,
		ownKeys: "Delete Backspace",
		title: vt.map((e) => s(e)).join("\n"),
		backdrop: /* @__PURE__ */ L.createElement(xt, {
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
			let n = d(), r = ne(n, t + 1, e[t]);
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
			let n = gt[t.key];
			if (n !== void 0) {
				t.preventDefault();
				let r = d(), i = re(r, e + 1, n * (t.shiftKey ? ht : mt));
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
			let t = d(), n = ae(t, e.deltaY < 0 ? 1 : -1);
			n.size !== t.size && (f(n), p("number of zones"));
		}
	});
}
//#endregion
//#region src/ZonePreview.tsx
var Ct = 220;
function wt(e) {
	let { useEffect: t, useMemo: n, useRef: r } = L, { params: i, zone: a, output: o } = e, c = R.i18n.useT(), l = Me(), u = r(null), d = i.zones.join(","), f = n(() => {
		if (!l) return null;
		let { L: e, width: t, height: n } = l.frame;
		return xe(be(e, t, n, l.sigma), i.size);
	}, [l, i.size]), p = n(() => {
		if (!l) return null;
		let { L: e, width: t, height: n } = l.frame;
		return xe(be(Ce(e, s(i)), t, n, l.sigma), i.size);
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
		r && r.putImageData(new ImageData(Se(m, i.size, a), t, n), 0, 0);
	}), l ? /* @__PURE__ */ L.createElement("canvas", {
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
			maxHeight: Ct,
			border: `1px solid ${R.ui.tokens.borderSubtle}`
		}
	}) : /* @__PURE__ */ L.createElement("div", { style: {
		padding: "24px 0",
		textAlign: "center"
	} }, /* @__PURE__ */ L.createElement(R.ui.Text, { tone: "muted" }, c("The zones appear here once the photo has rendered.")));
}
//#endregion
//#region src/Panel.tsx
var Tt = "Point at the photo to read the zone under the pointer and light that zone up. Esc ends it.";
function Et() {
	let { useEffect: e, useRef: r, useState: i } = L, { Slider: a } = R.components, { Button: o, Stack: s } = R.ui, c = R.develop.useParamScope(), l = R.i18n.useT(), u = J(), d = F(c.getParams(), u), [f, p] = i(null), [m, h] = i(!1), g = R.develop.useCanvasToolHeld(), _ = Ue(), v = c.maskId === null, y = r(g);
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
		v && ft(F(c.getParams(), u), S ? S.zone : null, S ? S.output : !1);
	}, [
		v,
		S?.zone,
		S?.output,
		d.size,
		C
	]), e(() => () => {
		v && (R.develop.setViewValues(null), y.current && R.develop.setCanvasTool(null));
	}, [v]), /* @__PURE__ */ L.createElement(s, {
		gap: 6,
		style: v ? { padding: 12 } : void 0
	}, v ? /* @__PURE__ */ L.createElement(wt, {
		params: d,
		zone: S ? S.zone : -1,
		output: x !== null && !f ? !1 : m
	}) : null, /* @__PURE__ */ L.createElement(St, {
		params: d,
		onHover: b
	}), /* @__PURE__ */ L.createElement(a, {
		label: l("Zones"),
		value: t(d.size),
		min: t(4),
		max: t(24),
		step: 1,
		defaultValue: t(u),
		onChange: (e) => c.setParams(I(oe(F(c.getParams(), q()), n(e)))),
		onCommit: () => c.commit("Zones number of zones")
	}), v ? /* @__PURE__ */ L.createElement(o, {
		size: "sm",
		active: g,
		title: l(Tt),
		onClick: () => R.develop.setCanvasTool(g ? null : qe)
	}, l("Read on image")) : null);
}
//#endregion
//#region src/index.tsx
var Dt = `${T}.panel`, $ = null;
function Ot() {
	let e = R.stores.useDevelopStore.getState();
	e.setDynParams(ge()), e.commitEdit("Zones reset", { detail: "All settings" });
}
function kt(e) {
	we(e), $ = e, e.registerProcessingStage(ot()), e.registerProcessingStage(dt()), e.registerSettings(Ve), e.registerPanel({
		id: Dt,
		title: "Zones",
		component: Et,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: Ot,
		mask: {
			component: Et,
			owns: [...D.map(k), A]
		}
	});
}
function At() {
	let e = $;
	if (e) {
		$ = null;
		for (let t of [E, Q]) try {
			e.unregisterProcessingStage(t);
		} catch (e) {
			console.warn("[zones] deactivate failed:", e);
		}
	}
}
//#endregion
export { Dt as PANEL_ID, kt as activate, At as deactivate };

//# sourceMappingURL=index.js.map