//#region src/model.ts
var e = Math.fround, t = {
	size: 10,
	zones: Array.from({ length: 25 }, () => -1)
}, n = (e) => typeof e == "number" && Number.isInteger(e) && e >= 4 && e <= 24;
function r(e) {
	for (let t = 1; t < e.size - 1; t++) if (e.zones[t] !== -1) return !1;
	return !0;
}
function i(t) {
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
function a(t) {
	let n = i(t), r = t.size, a = [], o = [];
	for (let t = 0; t < r - 1; t++) a.push(e(e(n[t + 1] - n[t]) * (r - 1))), o.push(e(100 * e(e((t + 1) * n[t]) - e(t * n[t + 1]))));
	return {
		size: r,
		rzscale: e((r - 1) / 100),
		scale: a,
		offset: o
	};
}
function o(t, n) {
	let r = e(n * t.rzscale), i = t.size - 2;
	return Math.trunc(r > 0 ? r < i ? r : i : 0);
}
function s(t, n) {
	let r = o(t, n);
	return e((r > 0 ? e(t.offset[r] / n) : 0) + t.scale[r]);
}
function c(t, n) {
	let r = e(n);
	return e(r * s(t, r));
}
var l = [
	.9642,
	1,
	.8249
], u = [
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
function d(e) {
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
var f = d(u), p = 216 / 24389, m = 24389 / 27, h = Math.cbrt(p), g = (e) => e > .008856451679035631 ? Math.cbrt(e) : (m * e + 16) / 116;
function _(e, t, n) {
	return 116 * g(u[3] * e + u[4] * t + u[5] * n) - 16;
}
//#endregion
//#region src/edit.ts
var v = Math.fround;
function y(e, t, n) {
	let r = t - 1;
	for (let i = 0; i < t - 1; i++) if (e[i + 1] >= n) {
		r = i;
		break;
	}
	return r < t - 1 && n > v(e[r] + v(v(e[r + 1] - e[r]) / 2)) && r++, r;
}
var b = (e, t) => t <= 0 || t >= e.size - 1;
function x(e, t, n) {
	let r = [...e.zones];
	return r[t] = n, {
		...e,
		zones: r
	};
}
function ee(e, t) {
	let n = y(i(e), e.size, t);
	return b(e, n) ? null : n;
}
function te(e, t) {
	return b(e, t) || e.zones[t] !== -1 ? e : x(e, t, i(e)[t]);
}
function S(e, t, n) {
	if (b(e, t)) return e;
	let r = i(e), a = v(n);
	return a > r[t - 1] && a < r[t + 1] ? a === e.zones[t] ? e : x(e, t, a) : e;
}
function ne(e, t, n) {
	return b(e, t) ? e : S(e, t, i(e)[t] + n);
}
function re(e, t) {
	let n = y(i(e), e.size, t);
	return b(e, n) || e.zones[n] === -1 ? null : x(e, n, -1);
}
var C = (e) => Math.min(24, Math.max(4, e));
function ie(e, t) {
	let n = [...e.zones];
	return n[C(e.size)] = -1, {
		size: C(e.size + t),
		zones: n
	};
}
function ae(e, t) {
	let n = C(Math.round(t)), r = e;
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
var w = "zones", T = `${w}.lab`, E = [
	"size",
	"zones",
	"active",
	"rzscale",
	"zoneMap"
], D = (e) => `${T}.${e}`, O = `${T}.untouched`, k = 7, se = 12;
function ce(e) {
	let t = a(e);
	return Array.from({ length: 2 * se }, (e, n) => n < t.scale.length ? [t.scale[n], t.offset[n]] : [1, 0]).flat();
}
var le = (e) => Array.from({ length: 4 * k }, (t, n) => n < 25 ? e.zones[n] : -1);
function A(e) {
	return {
		[D("size")]: e.size,
		[D("zones")]: le(e),
		[D("active")]: +!r(e),
		[D("rzscale")]: a(e).rzscale,
		[D("zoneMap")]: ce(e)
	};
}
var ue = (e) => e === -1 || typeof e == "number" && e >= 0 && e <= 1, de = (e) => n(e) ? e : t.size;
function fe(e) {
	return Array.isArray(e) && e.length === 4 * k && e.every(ue) ? e.slice(0, 25) : [...t.zones];
}
function j(e) {
	return {
		size: de(e[D("size")]),
		zones: fe(e[D("zones")])
	};
}
function pe(e) {
	if (e[D("size")] === void 0 && e[D("zones")] === void 0) return !0;
	let n = j(e);
	return e["zones.lab.untouched"] === !0 && n.size === t.size && n.zones.every((e) => e === -1);
}
function M(e, n) {
	return pe(e) ? {
		...t,
		size: n
	} : j(e);
}
var N = (e) => ({
	...A(e),
	[O]: void 0
}), P = () => ({
	...A(t),
	[O]: !0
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
		a[t * r + i] = _(s / o, c / o, l / o);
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
function F(e, t, n, r) {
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
function I(e, t) {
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
	return e.map((e) => c(t, e));
}
//#endregion
//#region src/rt.ts
var L, R;
function ye(e) {
	R = e, L = e.react;
}
var be = {
	encoding: "linear",
	primaries: "rec709"
}, xe = `${T}.`;
function z(e) {
	if (!e.photoId) return null;
	let t = {};
	for (let n of Object.keys(e.paramBag)) n.startsWith(xe) || (t[n] = e.paramBag[n]);
	return {
		photoId: e.photoId,
		params: e.previewParams ?? e.params,
		bag: t
	};
}
function B(e, t) {
	if (e.photoId !== t.photoId || e.params !== t.params) return !1;
	let n = Object.keys(e.bag);
	return n.length === Object.keys(t.bag).length && n.every((n) => Object.hasOwn(t.bag, n) && e.bag[n] === t.bag[n]);
}
var V = (e, t) => Math.max(e, t);
function Se(e, t, n) {
	let r = me(t, 320);
	return {
		photoId: e,
		frame: r,
		sigma: he(V(r.width, r.height), n)
	};
}
function Ce(e, t) {
	let n = e.sourceSize;
	return V(n.fullWidth, n.fullHeight) || V(n.width, n.height) || V(t.width, t.height);
}
function we(e) {
	let t = e.throttleMs ?? 150, n = !1, r = !1, i = !1, a = null, o = -Infinity, s = null, c = e.develop.getState(), l = !1, u = (t, n) => {
		s = n, e.publish(t);
	}, d = (e) => {
		let t = z(e), n = z(c);
		return e.paramBag !== c.paramBag && !!t && !!n && B(t, n);
	}, f = () => {
		a = null;
		let t = e.develop.getState(), d = z(t);
		if (n || !d || !l && s && B(s, d)) return;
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
	let n = R.develop.renderPhotoFloatFrame;
	return n ? n(e, t, {
		paramBag: P(),
		space: be,
		point: "pre-output"
	}) : Promise.resolve(null);
}
var H = null, U = /* @__PURE__ */ new Set();
function Ee(e) {
	H = e;
	for (let e of U) e();
}
var De = 0, W = null;
function Oe() {
	return L.useEffect(() => (De++ === 0 && (W = we({
		develop: R.stores.useDevelopStore,
		capture: Te,
		publish: Ee
	})), () => {
		--De > 0 || (W?.(), W = null, Ee(null));
	}), []), L.useSyncExternalStore((e) => (U.add(e), () => void U.delete(e)), () => H);
}
//#endregion
//#region src/reading.ts
var ke = 1e4, Ae = [
	[10, "X"],
	[9, "IX"],
	[5, "V"],
	[4, "IV"],
	[1, "I"]
];
function je(e) {
	if (e <= 0) return "0";
	let t = e, n = "";
	for (let [e, r] of Ae) for (; t >= e;) n += r, t -= e;
	return n;
}
function G(e, t) {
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
function K(e) {
	let t = je(e.zone);
	return e.beyond < 0 ? `◀ ${t}` : e.beyond > 0 ? `${t} ▶` : `${t}.${e.tenth}`;
}
function Me(e, t, n) {
	let r = e.size, a = i(e);
	return [t <= 0 ? -1e4 : n ? 100 * t / (r - 1) : 100 * a[t], t >= r - 2 ? ke : n ? 100 * (t + 1) / (r - 1) : 100 * a[t + 1]];
}
//#endregion
//#region src/settings.tsx
var Ne = "startSize", Pe = "How many zones Zones starts with on a photo or mask you haven't used it on, counted as its Zones slider counts them: 12 gives zones 0 to X. Photos and masks you have used it on keep the zones they have.";
function q() {
	let e = R.settings.get(Ne, 10);
	return n(e) ? e : 10;
}
function J() {
	let [e, t] = L.useState(q);
	return L.useEffect(() => R.settings.onChange(() => t(q())), []), e;
}
function Fe() {
	let { Slider: e } = R.components, t = R.i18n.useT();
	return /* @__PURE__ */ L.createElement(e, {
		label: t("Zones to start with"),
		title: t(Pe),
		value: J(),
		min: 4,
		max: 24,
		step: 1,
		defaultValue: 10,
		onChange: (e) => R.settings.set(Ne, e)
	});
}
var Ie = {
	title: "Zones",
	fields: [],
	component: Fe,
	keywords: [
		"zones to start with",
		"number of zones",
		"default",
		"zone system"
	]
}, Le = null, Y = /* @__PURE__ */ new Set();
function X(e) {
	Le = e;
	for (let e of Y) e();
}
function Re() {
	return L.useSyncExternalStore((e) => (Y.add(e), () => void Y.delete(e)), () => Le);
}
function ze(e, t, n) {
	if (t.w <= 0 || t.h <= 0) return null;
	let r = (n.x - t.x) / t.w, i = (n.y - t.y) / t.h;
	if (!(r >= 0 && r < 1 && i >= 0 && i < 1)) return null;
	let { L: a, width: o, height: s } = e.frame;
	return a[Math.floor(i * s) * o + Math.floor(r * o)];
}
function Be({ at: e, L: t }) {
	let n = R.i18n.useT(), r = R.ui.tokens, i = M(R.stores.useDevelopStore((e) => e.paramBag), J()), o = K(G(i.size, t)), s = K(G(i.size, c(a(i), t))), l = o === s ? o : `${o} → ${s}`;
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
	}, /* @__PURE__ */ L.createElement(R.ui.Text, { size: "xs" }, n("Zone {reading}", { reading: l })));
}
function Ve(e) {
	let t = Oe(), { imageRect: n } = R.develop.useDevelopOverlay(), r = Re();
	return L.useEffect(() => () => X(null), []), /* @__PURE__ */ L.createElement("div", {
		style: {
			position: "absolute",
			inset: 0,
			cursor: R.cursors.resolve("crosshair")
		},
		onPointerMove: (e) => {
			let r = R.develop.framePoint(e.currentTarget, e.clientX, e.clientY), i = t && n ? ze(t, n, r) : null;
			X(i === null ? null : {
				at: r,
				L: i
			});
		},
		onPointerLeave: () => X(null)
	}, r ? /* @__PURE__ */ L.createElement(Be, r) : null);
}
var He = {
	overlay: Ve,
	zoomable: !0
};
//#endregion
//#region src/stage.ts
function Z(e) {
	let t = e.toPrecision(10);
	return t.includes("e") ? e.toFixed(12) : t;
}
function Ue(e) {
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
var We = Z(p), Ge = Z(h), Ke = Z(m), qe = `vec3(${l.map(Z).join(", ")})`, Je = `
vec3 zsDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
vec3 zsEncode(vec3 x) {
  vec3 a = abs(x);
  return sign(x) * mix(a * 12.92, 1.055 * pow(a, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, a));
}
float zsF(float t) {
  return t > ${We} ? pow(t, 1.0 / 3.0) : (${Ke} * t + 16.0) / 116.0;
}
float zsFInv(float f) {
  return f > ${Ge} ? f * f * f : (116.0 * f - 16.0) / ${Ke};
}
vec3 zsLab(vec3 rgb) {
  const mat3 toXyz = ${Ue(u)};
  vec3 r = (toXyz * rgb) / ${qe};
  vec3 f = vec3(zsF(r.x), zsF(r.y), zsF(r.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 zsRgb(vec3 lab) {
  const mat3 toRgb = ${Ue(f)};
  float fy = (lab.x + 16.0) / 116.0;
  float fx = lab.y / 500.0 + fy;
  float fz = fy - lab.z / 200.0;
  return toRgb * (vec3(zsFInv(fx), zsFInv(fy), zsFInv(fz)) * ${qe});
}
`, Ye = "\n{\n  if (active != 0) {\n    vec3 zsPix = zsLab(zsDecode(c));\n    float zsTop = float(clamp(size, 4, 24) - 2);\n    float zsV = zsPix.x * rzscale;\n    int zsZone = int(zsV > 0.0 ? (zsV < zsTop ? zsV : zsTop) : 0.0);\n    vec4 zsRow = zoneMap[zsZone / 2];\n    vec2 zsLine = (zsZone & 1) == 0 ? zsRow.xy : zsRow.zw;\n    float zsGain = (zsZone > 0 ? zsLine.y / zsPix.x : 0.0) + zsLine.x;\n    c = zsEncode(zsRgb(zsPix * zsGain));\n  }\n}\n", Xe = {
	size: {
		glslType: "int",
		range: {
			min: 4,
			max: 24,
			step: 1
		}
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
}, Ze = [
	"active",
	"rzscale",
	"zoneMap"
], Qe = {
	size: "zones",
	zones: "zone borders",
	active: "active",
	rzscale: "zone scale",
	zoneMap: "zone lines"
};
function $e() {
	let e = A(t);
	return E.map((t) => {
		let n = e[D(t)], r = Qe[t], i = Ze.includes(t), a = Xe[t];
		return a ? {
			key: t,
			glslType: a.glslType,
			default: n,
			label: r,
			range: a.range,
			...i && { computed: i }
		} : {
			key: t,
			glslType: "vec4",
			length: t === "zones" ? k : se,
			default: n,
			label: r,
			...i && { computed: i }
		};
	});
}
function et() {
	return {
		id: T,
		name: "Zones",
		phase: "display-adjust",
		priority: 99,
		space: { encoding: "perceptual" },
		glsl: Ye,
		helpers: Je,
		uniforms: $e(),
		dataKeys: [{
			key: O,
			glslType: "bool",
			default: !0,
			label: "untouched"
		}],
		presetScope: "global",
		mask: { maskable: !0 },
		computeUniforms: ({ paramBag: e }) => {
			let t = A(j(e));
			return Object.fromEntries(Ze.map((e) => [e, t[D(e)]]));
		},
		dormantWhen: { active: 0 },
		after: ["tone-levels.levels"]
	};
}
//#endregion
//#region src/view.ts
var Q = `${w}.view`, tt = `${Q}.band`, nt = {
	colour: [
		1,
		1,
		0
	],
	amount: .6
}, rt = `
vec3 zvDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
float zvLightness(vec3 rgb) {
  float t = dot(vec3(${u.slice(3, 6).map(Z).join(", ")}), rgb);
  return 116.0 * (t > ${Z(p)} ? pow(t, 1.0 / 3.0) : (${Z(m)} * t + 16.0) / 116.0) - 16.0;
}
`, it = `
{
  if (band.z > 0.5) {
    float zvL = zvLightness(zvDecode(c));
    if (zvL >= band.x && zvL < band.y) c = mix(c, vec3(${nt.colour.map(Z).join(", ")}), ${Z(nt.amount)});
  }
}
`;
function at() {
	return {
		id: Q,
		name: "Zones highlight",
		phase: "display-adjust",
		priority: 99,
		after: [T],
		space: { encoding: "perceptual" },
		viewOnly: !0,
		presetScope: "per-image",
		glsl: it,
		helpers: rt,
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
function ot(e, t, n) {
	R.develop.setViewValues(t === null ? null : { [tt]: [
		...Me(e, t, n),
		1,
		0
	] });
}
var st = .3, ct = .01, lt = .05, ut = {
	ArrowRight: 1,
	ArrowUp: 1,
	ArrowLeft: -1,
	ArrowDown: -1
}, dt = (e) => `L* ${Math.round(e * 100)}`, ft = [
	"Lightness zones",
	"Scroll to change the number of zones",
	"Click a border to place a marker, then drag it",
	"Right-click a marker to remove it",
	"Arrow keys nudge a focused marker, Shift for a bigger step; Delete removes it",
	"Hover a zone to light it up on the photo"
], pt = (e) => {
	let t = Math.round(255 * Math.min(1, Math.max(0, e)));
	return `rgb(${t}, ${t}, ${t})`;
};
function mt(e, t, n) {
	let r = i(n);
	e.clearRect(0, 0, t, 30);
	let a = 1 / (n.size - 2), o = 30 * st;
	for (let i = 0; i < n.size - 1; i++) e.fillStyle = pt(a * i), e.fillRect(t * i / (n.size - 1), 0, t / (n.size - 1) + .5, o), e.fillRect(t * r[i], o, t * (r[i + 1] - r[i]) + .5, 21);
}
function ht({ params: e, onHover: t }) {
	let { useEffect: n, useRef: r, useState: a } = L, o = R.i18n.useT(), [s, c] = a(252), l = r(null);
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
		r && (r.setTransform(n, 0, 0, n, 0, 0), mt(r, s, e));
	}), /* @__PURE__ */ L.createElement("canvas", {
		ref: l,
		"aria-label": o("Zones drawn"),
		style: {
			display: "block",
			width: "100%",
			height: 30
		},
		onPointerMove: (n) => {
			let r = R.develop.framePoint(n.currentTarget, n.clientX, n.clientY), a = Math.min(1, Math.max(0, r.x / s)), o = r.y < 30 * st;
			t({
				zone: oe(i(e), e.size, a, o, -1),
				upper: o
			});
		},
		onPointerLeave: () => t(null)
	});
}
function gt(e) {
	let { useRef: t } = L, { MarkerStrip: n } = R.components, { params: r, onHover: a } = e, o = R.develop.useParamScope(), s = R.i18n.useT(), c = t(o);
	c.current = o;
	let l = t({
		placed: !1,
		moved: !1,
		border: 0
	}), u = i(r).slice(1, r.size - 1), d = () => M(c.current.getParams(), q()), f = (e) => c.current.setParams(N(e)), p = (e, t) => c.current.commit(`Zones ${e}`, t === void 0 ? void 0 : { detail: t }), m = (e) => `Border ${e} at ${dt(i(d())[e])}`, h = (e) => {
		let t = d(), n = re(t, e);
		if (!n) return;
		let r = y(i(t), t.size, e);
		f(n), p("remove border", `Border ${r} removed`);
	};
	return /* @__PURE__ */ L.createElement(n, {
		label: s("Lightness zones"),
		handleLabels: u.map((e, t) => s("Border {number}", { number: t + 1 })),
		formatValue: dt,
		values: u,
		min: 0,
		max: 1,
		keyStep: ct,
		pressMoves: !1,
		revealOnHover: !0,
		ownKeys: "Delete Backspace",
		title: ft.map((e) => s(e)).join("\n"),
		backdrop: /* @__PURE__ */ L.createElement(ht, {
			params: r,
			onHover: a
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
			let n = d(), r = S(n, t + 1, e[t]);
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
			let n = ut[t.key];
			if (n !== void 0) {
				t.preventDefault();
				let r = d(), i = ne(r, e + 1, n * (t.shiftKey ? lt : ct));
				if (i === r) return;
				f(i), p("move border", m(e + 1));
			} else (t.key === "Delete" || t.key === "Backspace") && (t.preventDefault(), h(i(d())[e + 1]));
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
var _t = 220;
function vt(e) {
	let { useEffect: t, useMemo: n, useRef: r } = L, { params: i, zone: o, output: s } = e, c = R.i18n.useT(), l = Oe(), u = r(null), d = i.zones.join(","), f = n(() => {
		if (!l) return null;
		let { L: e, width: t, height: n } = l.frame;
		return I(F(e, t, n, l.sigma), i.size);
	}, [l, i.size]), p = n(() => {
		if (!l) return null;
		let { L: e, width: t, height: n } = l.frame;
		return I(F(ve(e, a(i)), t, n, l.sigma), i.size);
	}, [
		l,
		i.size,
		d
	]), m = s ? p : f;
	return t(() => {
		let e = u.current;
		if (!e || !l || !m) return;
		let { width: t, height: n } = l.frame;
		e.width = t, e.height = n;
		let r = e.getContext("2d");
		r && r.putImageData(new ImageData(_e(m, i.size, o), t, n), 0, 0);
	}), l ? /* @__PURE__ */ L.createElement("canvas", {
		ref: u,
		"aria-label": c("Zone preview"),
		"data-zones": s ? "output" : "input",
		"data-zone": String(o),
		width: l.frame.width,
		height: l.frame.height,
		style: {
			display: "block",
			margin: "0 auto",
			maxWidth: "100%",
			maxHeight: _t,
			border: `1px solid ${R.ui.tokens.borderSubtle}`
		}
	}) : /* @__PURE__ */ L.createElement("div", { style: {
		padding: "24px 0",
		textAlign: "center"
	} }, /* @__PURE__ */ L.createElement(R.ui.Text, { tone: "muted" }, c("The zones appear here once the photo has rendered.")));
}
//#endregion
//#region src/Panel.tsx
var yt = "Point at the photo to read the zone under the pointer and light that zone up. Esc ends it.";
function bt() {
	let { useEffect: e, useRef: t, useState: n } = L, { Slider: r } = R.components, { Button: i, Stack: a } = R.ui, o = R.develop.useParamScope(), s = R.i18n.useT(), c = J(), l = M(o.getParams(), c), [u, d] = n(null), [f, p] = n(!1), m = R.develop.useCanvasToolHeld(), h = Re(), g = o.maskId === null, _ = t(m);
	_.current = m;
	let v = (e) => {
		d(e), e && p(e.upper);
	}, y = g && m && h ? G(l.size, h.L).zone : null, b = g ? u ? {
		zone: u.zone,
		output: u.upper
	} : y === null ? null : {
		zone: y,
		output: !1
	} : null, x = l.zones.join(",");
	return e(() => {
		g && ot(M(o.getParams(), c), b ? b.zone : null, b ? b.output : !1);
	}, [
		g,
		b?.zone,
		b?.output,
		l.size,
		x
	]), e(() => () => {
		g && (R.develop.setViewValues(null), _.current && R.develop.setCanvasTool(null));
	}, [g]), /* @__PURE__ */ L.createElement(a, {
		gap: 6,
		style: g ? { padding: 12 } : void 0
	}, g ? /* @__PURE__ */ L.createElement(vt, {
		params: l,
		zone: b ? b.zone : -1,
		output: y !== null && !u ? !1 : f
	}) : null, /* @__PURE__ */ L.createElement(gt, {
		params: l,
		onHover: v
	}), /* @__PURE__ */ L.createElement(r, {
		label: s("Zones"),
		value: l.size,
		min: 4,
		max: 24,
		step: 1,
		defaultValue: c,
		onChange: (e) => o.setParams(N(ae(M(o.getParams(), q()), e))),
		onCommit: () => o.commit("Zones number of zones")
	}), g ? /* @__PURE__ */ L.createElement(i, {
		size: "sm",
		active: m,
		title: s(yt),
		onClick: () => R.develop.setCanvasTool(m ? null : He)
	}, s("Read on image")) : null);
}
//#endregion
//#region src/index.tsx
var xt = `${w}.panel`, $ = null;
function St() {
	let e = R.stores.useDevelopStore.getState();
	e.setDynParams(P()), e.commitEdit("Zones reset", { detail: "All settings" });
}
function Ct(e) {
	ye(e), $ = e, e.registerProcessingStage(et()), e.registerProcessingStage(at()), e.registerSettings(Ie), e.registerPanel({
		id: xt,
		title: "Zones",
		component: bt,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: St,
		mask: {
			component: bt,
			owns: [...E.map(D), O]
		}
	});
}
function wt() {
	let e = $;
	if (e) {
		$ = null;
		for (let t of [T, Q]) try {
			e.unregisterProcessingStage(t);
		} catch (e) {
			console.warn("[zones] deactivate failed:", e);
		}
	}
}
//#endregion
export { xt as PANEL_ID, Ct as activate, wt as deactivate };

//# sourceMappingURL=index.js.map