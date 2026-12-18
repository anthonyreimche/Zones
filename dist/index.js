//#region src/model.ts
var e = Math.fround, t = {
	size: 10,
	zones: Array.from({ length: 25 }, () => -1)
};
function n(e) {
	for (let t = 1; t < e.size - 1; t++) if (e.zones[t] !== -1) return !1;
	return !0;
}
function r(t) {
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
function i(t) {
	let n = r(t), i = t.size, a = [], o = [];
	for (let t = 0; t < i - 1; t++) a.push(e(e(n[t + 1] - n[t]) * (i - 1))), o.push(e(100 * e(e((t + 1) * n[t]) - e(t * n[t + 1]))));
	return {
		size: i,
		rzscale: e((i - 1) / 100),
		scale: a,
		offset: o
	};
}
function a(t, n) {
	let r = e(n * t.rzscale), i = t.size - 2;
	return Math.trunc(r > 0 ? r < i ? r : i : 0);
}
function o(t, n) {
	let r = a(t, n);
	return e((r > 0 ? e(t.offset[r] / n) : 0) + t.scale[r]);
}
function s(t, n) {
	let r = e(n);
	return e(r * o(t, r));
}
var c = [
	.9642,
	1,
	.8249
], l = [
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
function u(e) {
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
var d = u(l), f = 216 / 24389, p = 24389 / 27, m = Math.cbrt(f), h = (e) => e > .008856451679035631 ? Math.cbrt(e) : (p * e + 16) / 116;
function g(e, t, n) {
	return 116 * h(l[3] * e + l[4] * t + l[5] * n) - 16;
}
//#endregion
//#region src/edit.ts
var _ = Math.fround;
function v(e, t, n) {
	let r = t - 1;
	for (let i = 0; i < t - 1; i++) if (e[i + 1] >= n) {
		r = i;
		break;
	}
	return r < t - 1 && n > _(e[r] + _(_(e[r + 1] - e[r]) / 2)) && r++, r;
}
var y = (e, t) => t <= 0 || t >= e.size - 1;
function b(e, t, n) {
	let r = [...e.zones];
	return r[t] = n, {
		...e,
		zones: r
	};
}
function ee(e, t) {
	let n = v(r(e), e.size, t);
	return y(e, n) ? null : n;
}
function te(e, t) {
	return y(e, t) || e.zones[t] !== -1 ? e : b(e, t, r(e)[t]);
}
function x(e, t, n) {
	if (y(e, t)) return e;
	let i = r(e), a = _(n);
	return a > i[t - 1] && a < i[t + 1] ? a === e.zones[t] ? e : b(e, t, a) : e;
}
function ne(e, t, n) {
	return y(e, t) ? e : x(e, t, r(e)[t] + n);
}
function re(e, t) {
	let n = v(r(e), e.size, t);
	return y(e, n) || e.zones[n] === -1 ? null : b(e, n, -1);
}
var S = (e) => Math.min(24, Math.max(4, e));
function C(e, t) {
	let n = [...e.zones];
	return n[S(e.size)] = -1, {
		size: S(e.size + t),
		zones: n
	};
}
function ie(e, t) {
	let n = S(Math.round(t)), r = e;
	for (; r.size !== n;) r = C(r, Math.sign(n - r.size));
	return r;
}
function ae(e, t, n, r, i) {
	if (r) return Math.trunc(n / (1 / (t - 1)));
	for (let r = 0; r < t - 1; r++) if (n >= e[r] && n < e[r + 1]) return r;
	return i;
}
//#endregion
//#region src/params.ts
var w = "zones", T = `${w}.lab`, oe = [
	"size",
	"zones",
	"active",
	"rzscale",
	"zoneMap"
], E = (e) => `${T}.${e}`, D = 7, O = 12;
function se(e) {
	let t = i(e);
	return Array.from({ length: 2 * O }, (e, n) => n < t.scale.length ? [t.scale[n], t.offset[n]] : [1, 0]).flat();
}
var ce = (e) => Array.from({ length: 4 * D }, (t, n) => n < 25 ? e.zones[n] : -1);
function k(e) {
	return {
		[E("size")]: e.size,
		[E("zones")]: ce(e),
		[E("active")]: +!n(e),
		[E("rzscale")]: i(e).rzscale,
		[E("zoneMap")]: se(e)
	};
}
var le = (e) => e === -1 || typeof e == "number" && e >= 0 && e <= 1;
function ue(e) {
	return typeof e == "number" && Number.isInteger(e) && e >= 4 && e <= 24 ? e : t.size;
}
function de(e) {
	return Array.isArray(e) && e.length === 4 * D && e.every(le) ? e.slice(0, 25) : [...t.zones];
}
function A(e) {
	return {
		size: ue(e[E("size")]),
		zones: de(e[E("zones")])
	};
}
var j = () => k(t);
function fe(e, t) {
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
		a[t * r + i] = g(s / o, c / o, l / o);
	}
	return {
		L: a,
		width: r,
		height: i
	};
}
function pe(e, t) {
	return 20 * e / Math.max(1, t);
}
function me(e) {
	let t = Math.max(1, Math.ceil(3 * e)), n = new Float32Array(2 * t + 1), r = 0;
	for (let i = -t; i <= t; i++) {
		let a = Math.exp(-(i * i) / (2 * e * e));
		n[i + t] = a, r += a;
	}
	return n.map((e) => e / r);
}
function M(e, t, n, r) {
	if (!(r > .05)) return e.map((e) => Math.min(100, Math.max(0, e)));
	let i = me(r), a = (i.length - 1) / 2, o = new Float32Array(e.length);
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
function N(e, t) {
	let n = t - 2;
	return Uint8Array.from(e, (e) => {
		let r = Math.fround(Math.fround(e * (t - 1)) / 100);
		return Math.trunc(r > 0 ? r < n ? r : n : 0);
	});
}
function he(e, t, n) {
	let r = new Uint8ClampedArray(e.length * 4);
	return e.forEach((e, i) => {
		let a = Math.trunc(255 * Math.min(1, Math.max(0, 1 / (t - 1) * e))), o = e === n;
		r[4 * i] = o ? 255 : a, r[4 * i + 1] = o ? 255 : a, r[4 * i + 2] = o ? 0 : a, r[4 * i + 3] = 255;
	}), r;
}
function ge(e, t) {
	return e.map((e) => s(t, e));
}
//#endregion
//#region src/rt.ts
var P, F;
function _e(e) {
	F = e, P = e.react;
}
var ve = {
	encoding: "linear",
	primaries: "rec709"
}, ye = `${T}.`;
function I(e) {
	if (!e.photoId) return null;
	let t = {};
	for (let n of Object.keys(e.paramBag)) n.startsWith(ye) || (t[n] = e.paramBag[n]);
	return {
		photoId: e.photoId,
		params: e.previewParams ?? e.params,
		bag: t
	};
}
function be(e, t) {
	if (e.photoId !== t.photoId || e.params !== t.params) return !1;
	let n = Object.keys(e.bag);
	return n.length === Object.keys(t.bag).length && n.every((n) => Object.hasOwn(t.bag, n) && e.bag[n] === t.bag[n]);
}
var L = (e, t) => Math.max(e, t);
function xe(e, t, n) {
	let r = fe(t, 320);
	return {
		photoId: e,
		frame: r,
		sigma: pe(L(r.width, r.height), n)
	};
}
function Se(e, t) {
	let n = e.sourceSize;
	return L(n.fullWidth, n.fullHeight) || L(n.width, n.height) || L(t.width, t.height);
}
function Ce(e) {
	let t = e.throttleMs ?? 150, n = !1, r = !1, i = !1, a = null, o = -Infinity, s = null, c = e.develop.getState(), l = !1, u = (t, n) => {
		s = n, e.publish(t);
	}, d = (e) => {
		let t = I(e), n = I(c);
		return e.paramBag !== c.paramBag && !!t && !!n && be(t, n);
	}, f = () => {
		a = null;
		let t = e.develop.getState(), d = I(t);
		if (n || !d || !l && s && be(s, d)) return;
		l = !1, c = t;
		let f = d.photoId, m = () => !n && e.develop.getState().photoId === f;
		r = !0, o = Date.now(), e.capture(f, d.params).then((t) => {
			m() && u(t ? xe(f, t, Se(e.develop.getState(), t)) : null, d);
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
function we(e, t) {
	let n = F.develop.renderPhotoFloatFrame;
	return n ? n(e, t, {
		paramBag: j(),
		space: ve,
		point: "pre-output"
	}) : Promise.resolve(null);
}
var R = null, z = /* @__PURE__ */ new Set();
function B(e) {
	R = e;
	for (let e of z) e();
}
var V = 0, H = null;
function U() {
	return P.useEffect(() => (V++ === 0 && (H = Ce({
		develop: F.stores.useDevelopStore,
		capture: we,
		publish: B
	})), () => {
		--V > 0 || (H?.(), H = null, B(null));
	}), []), P.useSyncExternalStore((e) => (z.add(e), () => void z.delete(e)), () => R);
}
//#endregion
//#region src/reading.ts
var Te = 1e4, Ee = [
	[10, "X"],
	[9, "IX"],
	[5, "V"],
	[4, "IV"],
	[1, "I"]
];
function De(e) {
	if (e <= 0) return "0";
	let t = e, n = "";
	for (let [e, r] of Ee) for (; t >= e;) n += r, t -= e;
	return n;
}
function W(e, t) {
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
function G(e) {
	let t = De(e.zone);
	return e.beyond < 0 ? `◀ ${t}` : e.beyond > 0 ? `${t} ▶` : `${t}.${e.tenth}`;
}
function Oe(e, t, n) {
	let i = e.size, a = r(e);
	return [t <= 0 ? -1e4 : n ? 100 * t / (i - 1) : 100 * a[t], t >= i - 2 ? Te : n ? 100 * (t + 1) / (i - 1) : 100 * a[t + 1]];
}
//#endregion
//#region src/Pointing.tsx
var K = null, q = /* @__PURE__ */ new Set();
function J(e) {
	K = e;
	for (let e of q) e();
}
function Y() {
	return P.useSyncExternalStore((e) => (q.add(e), () => void q.delete(e)), () => K);
}
function ke(e, t, n) {
	if (t.w <= 0 || t.h <= 0) return null;
	let r = (n.x - t.x) / t.w, i = (n.y - t.y) / t.h;
	if (!(r >= 0 && r < 1 && i >= 0 && i < 1)) return null;
	let { L: a, width: o, height: s } = e.frame;
	return a[Math.floor(i * s) * o + Math.floor(r * o)];
}
function Ae({ at: e, L: t }) {
	let n = F.i18n.useT(), r = F.ui.tokens, a = A(F.stores.useDevelopStore((e) => e.paramBag)), o = G(W(a.size, t)), c = G(W(a.size, s(i(a), t))), l = o === c ? o : `${o} → ${c}`;
	return /* @__PURE__ */ P.createElement("div", {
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
	}, /* @__PURE__ */ P.createElement(F.ui.Text, { size: "xs" }, n("Zone {reading}", { reading: l })));
}
function je(e) {
	let t = U(), { imageRect: n } = F.develop.useDevelopOverlay(), r = Y();
	return P.useEffect(() => () => J(null), []), /* @__PURE__ */ P.createElement("div", {
		style: {
			position: "absolute",
			inset: 0,
			cursor: F.cursors.resolve("crosshair")
		},
		onPointerMove: (e) => {
			let r = F.develop.framePoint(e.currentTarget, e.clientX, e.clientY), i = t && n ? ke(t, n, r) : null;
			J(i === null ? null : {
				at: r,
				L: i
			});
		},
		onPointerLeave: () => J(null)
	}, r ? /* @__PURE__ */ P.createElement(Ae, r) : null);
}
var Me = {
	overlay: je,
	zoomable: !0
};
//#endregion
//#region src/stage.ts
function X(e) {
	let t = e.toPrecision(10);
	return t.includes("e") ? e.toFixed(12) : t;
}
function Z(e) {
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
	].map((t) => X(e[t])).join(", ")})`;
}
var Ne = X(f), Pe = X(m), Fe = X(p), Ie = `vec3(${c.map(X).join(", ")})`, Le = `
vec3 zsDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
vec3 zsEncode(vec3 x) {
  vec3 a = abs(x);
  return sign(x) * mix(a * 12.92, 1.055 * pow(a, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, a));
}
float zsF(float t) {
  return t > ${Ne} ? pow(t, 1.0 / 3.0) : (${Fe} * t + 16.0) / 116.0;
}
float zsFInv(float f) {
  return f > ${Pe} ? f * f * f : (116.0 * f - 16.0) / ${Fe};
}
vec3 zsLab(vec3 rgb) {
  const mat3 toXyz = ${Z(l)};
  vec3 r = (toXyz * rgb) / ${Ie};
  vec3 f = vec3(zsF(r.x), zsF(r.y), zsF(r.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 zsRgb(vec3 lab) {
  const mat3 toRgb = ${Z(d)};
  float fy = (lab.x + 16.0) / 116.0;
  float fx = lab.y / 500.0 + fy;
  float fz = fy - lab.z / 200.0;
  return toRgb * (vec3(zsFInv(fx), zsFInv(fy), zsFInv(fz)) * ${Ie});
}
`, Re = "\n{\n  if (active != 0) {\n    vec3 zsPix = zsLab(zsDecode(c));\n    float zsTop = float(clamp(size, 4, 24) - 2);\n    float zsV = zsPix.x * rzscale;\n    int zsZone = int(zsV > 0.0 ? (zsV < zsTop ? zsV : zsTop) : 0.0);\n    vec4 zsRow = zoneMap[zsZone / 2];\n    vec2 zsLine = (zsZone & 1) == 0 ? zsRow.xy : zsRow.zw;\n    float zsGain = (zsZone > 0 ? zsLine.y / zsPix.x : 0.0) + zsLine.x;\n    c = zsEncode(zsRgb(zsPix * zsGain));\n  }\n}\n", ze = {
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
}, Be = [
	"active",
	"rzscale",
	"zoneMap"
], Ve = {
	size: "zones",
	zones: "zone borders",
	active: "active",
	rzscale: "zone scale",
	zoneMap: "zone lines"
};
function He() {
	let e = k(t);
	return oe.map((t) => {
		let n = e[E(t)], r = Ve[t], i = Be.includes(t), a = ze[t];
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
			length: t === "zones" ? D : O,
			default: n,
			label: r,
			...i && { computed: i }
		};
	});
}
function Ue() {
	return {
		id: T,
		name: "Zones",
		phase: "display-adjust",
		priority: 99,
		space: { encoding: "perceptual" },
		glsl: Re,
		helpers: Le,
		uniforms: He(),
		presetScope: "global",
		mask: { maskable: !0 },
		computeUniforms: ({ paramBag: e }) => {
			let t = k(A(e));
			return Object.fromEntries(Be.map((e) => [e, t[E(e)]]));
		},
		dormantWhen: { active: 0 },
		after: ["tone-levels.levels"]
	};
}
//#endregion
//#region src/view.ts
var Q = `${w}.view`, We = `${Q}.band`, Ge = {
	colour: [
		1,
		1,
		0
	],
	amount: .6
}, Ke = `
vec3 zvDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
float zvLightness(vec3 rgb) {
  float t = dot(vec3(${l.slice(3, 6).map(X).join(", ")}), rgb);
  return 116.0 * (t > ${X(f)} ? pow(t, 1.0 / 3.0) : (${X(p)} * t + 16.0) / 116.0) - 16.0;
}
`, qe = `
{
  if (band.z > 0.5) {
    float zvL = zvLightness(zvDecode(c));
    if (zvL >= band.x && zvL < band.y) c = mix(c, vec3(${Ge.colour.map(X).join(", ")}), ${X(Ge.amount)});
  }
}
`;
function Je() {
	return {
		id: Q,
		name: "Zones highlight",
		phase: "display-adjust",
		priority: 99,
		after: [T],
		space: { encoding: "perceptual" },
		viewOnly: !0,
		presetScope: "per-image",
		glsl: qe,
		helpers: Ke,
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
function Ye(e, t, n) {
	F.develop.setViewValues(t === null ? null : { [We]: [
		...Oe(e, t, n),
		1,
		0
	] });
}
var Xe = .3, Ze = .01, Qe = .05, $e = {
	ArrowRight: 1,
	ArrowUp: 1,
	ArrowLeft: -1,
	ArrowDown: -1
}, et = (e) => `L* ${Math.round(e * 100)}`, tt = [
	"Lightness zones",
	"Scroll to change the number of zones",
	"Click a border to place a marker, then drag it",
	"Right-click a marker to remove it",
	"Arrow keys nudge a focused marker, Shift for a bigger step; Delete removes it",
	"Hover a zone to light it up on the photo"
], nt = (e) => {
	let t = Math.round(255 * Math.min(1, Math.max(0, e)));
	return `rgb(${t}, ${t}, ${t})`;
};
function rt(e, t, n) {
	let i = r(n);
	e.clearRect(0, 0, t, 30);
	let a = 1 / (n.size - 2), o = 30 * Xe;
	for (let r = 0; r < n.size - 1; r++) e.fillStyle = nt(a * r), e.fillRect(t * r / (n.size - 1), 0, t / (n.size - 1) + .5, o), e.fillRect(t * i[r], o, t * (i[r + 1] - i[r]) + .5, 21);
}
function it({ params: e, onHover: t }) {
	let { useEffect: n, useRef: i, useState: a } = P, o = F.i18n.useT(), [s, c] = a(252), l = i(null);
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
		r && (r.setTransform(n, 0, 0, n, 0, 0), rt(r, s, e));
	}), /* @__PURE__ */ P.createElement("canvas", {
		ref: l,
		"aria-label": o("Zones drawn"),
		style: {
			display: "block",
			width: "100%",
			height: 30
		},
		onPointerMove: (n) => {
			let i = F.develop.framePoint(n.currentTarget, n.clientX, n.clientY), a = Math.min(1, Math.max(0, i.x / s)), o = i.y < 30 * Xe;
			t({
				zone: ae(r(e), e.size, a, o, -1),
				upper: o
			});
		},
		onPointerLeave: () => t(null)
	});
}
function at(e) {
	let { useRef: t } = P, { MarkerStrip: n } = F.components, { params: i, onHover: a } = e, o = F.develop.useParamScope(), s = F.i18n.useT(), c = t(o);
	c.current = o;
	let l = t({
		placed: !1,
		moved: !1,
		border: 0
	}), u = r(i).slice(1, i.size - 1), d = () => A(c.current.getParams()), f = (e) => c.current.setParams(k(e)), p = (e, t) => c.current.commit(`Zones ${e}`, t === void 0 ? void 0 : { detail: t }), m = (e) => `Border ${e} at ${et(r(d())[e])}`, h = (e) => {
		let t = d(), n = re(t, e);
		if (!n) return;
		let i = v(r(t), t.size, e);
		f(n), p("remove border", `Border ${i} removed`);
	};
	return /* @__PURE__ */ P.createElement(n, {
		label: s("Lightness zones"),
		handleLabels: u.map((e, t) => s("Border {number}", { number: t + 1 })),
		formatValue: et,
		values: u,
		min: 0,
		max: 1,
		keyStep: Ze,
		pressMoves: !1,
		revealOnHover: !0,
		ownKeys: "Delete Backspace",
		title: tt.map((e) => s(e)).join("\n"),
		backdrop: /* @__PURE__ */ P.createElement(it, {
			params: i,
			onHover: a
		}),
		pick: (e) => {
			let t = ee(i, e);
			return t === null ? null : t - 1;
		},
		handleShown: (e) => i.zones[e + 1] !== -1,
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
			let n = d(), r = x(n, t + 1, e[t]);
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
			let n = $e[t.key];
			if (n !== void 0) {
				t.preventDefault();
				let r = d(), i = ne(r, e + 1, n * (t.shiftKey ? Qe : Ze));
				if (i === r) return;
				f(i), p("move border", m(e + 1));
			} else (t.key === "Delete" || t.key === "Backspace") && (t.preventDefault(), h(r(d())[e + 1]));
		},
		onContextMenu: (e, t) => {
			t.preventDefault(), h(e);
		},
		onWheel: (e) => {
			if (e.deltaY === 0) return;
			e.preventDefault();
			let t = d(), n = C(t, e.deltaY < 0 ? 1 : -1);
			n.size !== t.size && (f(n), p("number of zones"));
		}
	});
}
//#endregion
//#region src/ZonePreview.tsx
var ot = 220;
function st(e) {
	let { useEffect: t, useMemo: n, useRef: r } = P, { params: a, zone: o, output: s } = e, c = F.i18n.useT(), l = U(), u = r(null), d = a.zones.join(","), f = n(() => {
		if (!l) return null;
		let { L: e, width: t, height: n } = l.frame;
		return N(M(e, t, n, l.sigma), a.size);
	}, [l, a.size]), p = n(() => {
		if (!l) return null;
		let { L: e, width: t, height: n } = l.frame;
		return N(M(ge(e, i(a)), t, n, l.sigma), a.size);
	}, [
		l,
		a.size,
		d
	]), m = s ? p : f;
	return t(() => {
		let e = u.current;
		if (!e || !l || !m) return;
		let { width: t, height: n } = l.frame;
		e.width = t, e.height = n;
		let r = e.getContext("2d");
		r && r.putImageData(new ImageData(he(m, a.size, o), t, n), 0, 0);
	}), l ? /* @__PURE__ */ P.createElement("canvas", {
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
			maxHeight: ot,
			border: `1px solid ${F.ui.tokens.borderSubtle}`
		}
	}) : /* @__PURE__ */ P.createElement("div", { style: {
		padding: "24px 0",
		textAlign: "center"
	} }, /* @__PURE__ */ P.createElement(F.ui.Text, { tone: "muted" }, c("The zones appear here once the photo has rendered.")));
}
//#endregion
//#region src/Panel.tsx
var ct = "Point at the photo to read the zone under the pointer and light that zone up. Esc ends it.";
function lt() {
	let { useEffect: e, useRef: t, useState: n } = P, { Slider: r } = F.components, { Button: i, Stack: a } = F.ui, o = F.develop.useParamScope(), s = F.i18n.useT(), c = A(o.getParams()), [l, u] = n(null), [d, f] = n(!1), p = F.develop.useCanvasToolHeld(), m = Y(), h = o.maskId === null, g = t(p);
	g.current = p;
	let _ = (e) => {
		u(e), e && f(e.upper);
	}, v = h && p && m ? W(c.size, m.L).zone : null, y = h ? l ? {
		zone: l.zone,
		output: l.upper
	} : v === null ? null : {
		zone: v,
		output: !1
	} : null, b = c.zones.join(",");
	return e(() => {
		h && Ye(A(o.getParams()), y ? y.zone : null, y ? y.output : !1);
	}, [
		h,
		y?.zone,
		y?.output,
		c.size,
		b
	]), e(() => () => {
		h && (F.develop.setViewValues(null), g.current && F.develop.setCanvasTool(null));
	}, [h]), /* @__PURE__ */ P.createElement(a, {
		gap: 6,
		style: h ? { padding: 12 } : void 0
	}, h ? /* @__PURE__ */ P.createElement(st, {
		params: c,
		zone: y ? y.zone : -1,
		output: v !== null && !l ? !1 : d
	}) : null, /* @__PURE__ */ P.createElement(at, {
		params: c,
		onHover: _
	}), /* @__PURE__ */ P.createElement(r, {
		label: s("Zones"),
		value: c.size,
		min: 4,
		max: 24,
		step: 1,
		defaultValue: 10,
		onChange: (e) => o.setParams(k(ie(A(o.getParams()), e))),
		onCommit: () => o.commit("Zones number of zones")
	}), h ? /* @__PURE__ */ P.createElement(i, {
		size: "sm",
		active: p,
		title: s(ct),
		onClick: () => F.develop.setCanvasTool(p ? null : Me)
	}, s("Read on image")) : null);
}
//#endregion
//#region src/index.tsx
var ut = `${w}.panel`, $ = null;
function dt() {
	let e = F.stores.useDevelopStore.getState();
	e.setDynParams(j()), e.commitEdit("Zones reset", { detail: "All settings" });
}
function ft(e) {
	_e(e), $ = e, e.registerProcessingStage(Ue()), e.registerProcessingStage(Je()), e.registerPanel({
		id: ut,
		title: "Zones",
		component: lt,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: dt,
		mask: {
			component: lt,
			owns: oe.map(E)
		}
	});
}
function pt() {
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
export { ut as PANEL_ID, ft as activate, pt as deactivate };

//# sourceMappingURL=index.js.map