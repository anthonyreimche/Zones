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
	let n = r(e), i = v(n, e.size, t);
	return y(e, i) ? null : e.zones[i] === -1 ? {
		border: i,
		params: b(e, i, n[i]),
		changed: !0
	} : {
		border: i,
		params: e,
		changed: !1
	};
}
function te(e, t, n) {
	if (y(e, t)) return e;
	let i = r(e), a = _(n);
	return a > i[t - 1] && a < i[t + 1] ? a === e.zones[t] ? e : b(e, t, a) : e;
}
function ne(e, t, n) {
	return y(e, t) ? e : te(e, t, r(e)[t] + n);
}
function x(e, t) {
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
function w(e, t) {
	let n = S(Math.round(t)), r = e;
	for (; r.size !== n;) r = C(r, Math.sign(n - r.size));
	return r;
}
function T(e, t, n, r, i) {
	let a = [];
	for (let o = 1; o < e.size - 1; o++) {
		let s = n === null ? NaN : n / r;
		if (!(s > t[o] - (t[o] - t[o - 1]) / 2 && s < t[o] + (t[o + 1] - t[o]) / 2) && e.zones[o] === -1) continue;
		let c = r * t[o], l = n !== null && c - i / 2 < n && c + i / 2 > n;
		a.push({
			border: o,
			filled: l
		});
	}
	return a;
}
function re(e, t, n, r, i) {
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
], k = (e) => `${D}.${e}`, A = 7, j = 12;
function ie(e) {
	let t = i(e);
	return Array.from({ length: 2 * j }, (e, n) => n < t.scale.length ? [t.scale[n], t.offset[n]] : [1, 0]).flat();
}
var ae = (e) => Array.from({ length: 4 * A }, (t, n) => n < 25 ? e.zones[n] : -1);
function M(e) {
	return {
		[k("size")]: e.size,
		[k("zones")]: ae(e),
		[k("active")]: +!n(e),
		[k("rzscale")]: i(e).rzscale,
		[k("zoneMap")]: ie(e)
	};
}
var oe = (e) => e === -1 || typeof e == "number" && e >= 0 && e <= 1;
function se(e) {
	return typeof e == "number" && Number.isInteger(e) && e >= 4 && e <= 24 ? e : t.size;
}
function ce(e) {
	return Array.isArray(e) && e.length === 4 * A && e.every(oe) ? e.slice(0, 25) : [...t.zones];
}
function N(e) {
	return {
		size: se(e[k("size")]),
		zones: ce(e[k("zones")])
	};
}
var P = () => M(t), F, I;
function le(e) {
	I = e, F = e.react;
}
var L = .3, R = 7, ue = .01, de = .05, fe = "Lightness zones\nScroll to change the number of zones\nClick a border to place a marker, then drag it\nRight-click a marker to remove it", z = (e) => {
	let t = Math.round(255 * Math.min(1, Math.max(0, e)));
	return `rgb(${t}, ${t}, ${t})`;
};
function pe(e, t, n, i) {
	let a = t - 10, o = r(n);
	e.clearRect(0, 0, t, 40), e.fillStyle = z(.15), e.fillRect(0, 0, t, 40);
	let s = 1 / (n.size - 2), c = 30 * L;
	for (let t = 0; t < n.size - 1; t++) e.fillStyle = z(s * t), e.fillRect(5 + a * t / (n.size - 1), 5, a / (n.size - 1) + .5, c), e.fillRect(5 + a * o[t], 14, a * (o[t + 1] - o[t]) + .5, 21);
	e.lineWidth = 1, e.strokeStyle = z(.1), e.strokeRect(5.5, 5.5, a - 1, 29), e.fillStyle = z(.6), e.strokeStyle = z(.6);
	for (let t of T(n, o, i, a, R)) {
		let n = 5 + a * o[t.border];
		e.beginPath(), e.moveTo(n - R / 2, 39), e.lineTo(n, 32), e.lineTo(n + R / 2, 39), e.closePath(), t.filled ? e.fill() : e.stroke();
	}
}
function me(e) {
	let { useEffect: t, useRef: n, useState: i } = F, { params: a, onHover: o } = e, s = I.develop.useParamScope(), c = n(s);
	c.current = s;
	let [l, u] = i(252), [d, f] = i(null), p = n(null), m = n(null), h = n(null), g = n(-1), _ = l - 10;
	t(() => {
		let e = p.current;
		if (!e || typeof ResizeObserver > "u") return;
		let t = new ResizeObserver((e) => {
			let t = Math.round(e[0].contentRect.width);
			t > 40 && u(t);
		});
		return t.observe(e), () => t.disconnect();
	}, []), t(() => {
		let e = m.current;
		if (!e) return;
		let t = window.devicePixelRatio || 1;
		e.width = Math.round(l * t), e.height = Math.round(40 * t);
		let n = e.getContext("2d");
		n && (n.setTransform(t, 0, 0, t, 0, 0), pe(n, l, a, d));
	});
	let v = () => N(c.current.getParams()), y = (e) => c.current.setParams(M(e)), b = (e) => c.current.commit(`Zones ${e}`);
	t(() => {
		let e = m.current;
		if (!e) return;
		let t = (e) => {
			if (e.deltaY === 0) return;
			e.preventDefault();
			let t = v(), n = C(t, e.deltaY < 0 ? 1 : -1);
			n.size !== t.size && (y(n), b("number of zones"));
		};
		return e.addEventListener("wheel", t, { passive: !1 }), () => e.removeEventListener("wheel", t);
	}, []);
	let S = (e) => {
		let t = e.currentTarget.getBoundingClientRect(), n = t.width > 0 ? l / t.width : 1, r = Math.min(_, Math.max(0, (e.clientX - t.left) * n - 5)), i = (e.clientY - t.top) * n - 5;
		return {
			px: r,
			x: r / _,
			upper: i < 30 * L
		};
	}, w = (e) => {
		if (e.button !== 0) return;
		let { x: t } = S(e), n = ee(v(), t);
		n && (e.currentTarget.setPointerCapture?.(e.pointerId), n.changed && y(n.params), g.current = n.border, h.current = {
			border: n.border,
			placed: n.changed,
			moved: !1
		});
	}, T = (e) => {
		let { px: t, x: n, upper: i } = S(e), a = h.current;
		if (a) {
			let e = v(), t = te(e, a.border, n);
			if (t === e) return;
			y(t), a.moved = !0;
			return;
		}
		f(t);
		let s = v();
		o({
			zone: re(r(s), s.size, n, i, -1),
			upper: i
		});
	}, E = (e) => {
		let t = h.current;
		h.current = null, e.currentTarget.releasePointerCapture?.(e.pointerId), t?.moved ? b("move border") : t?.placed && b("place border");
	};
	return /* @__PURE__ */ F.createElement("div", {
		ref: p,
		style: { width: "100%" }
	}, /* @__PURE__ */ F.createElement("canvas", {
		ref: m,
		"aria-label": "Lightness zones",
		title: fe,
		tabIndex: 0,
		style: {
			display: "block",
			width: "100%",
			height: 40,
			touchAction: "none"
		},
		onPointerDown: w,
		onPointerMove: T,
		onPointerUp: E,
		onPointerCancel: E,
		onPointerLeave: () => {
			h.current || (f(null), o(null));
		},
		onContextMenu: (e) => {
			e.preventDefault();
			let t = x(v(), S(e).x);
			t && (y(t), b("remove border"));
		},
		onKeyDown: (e) => {
			let t = g.current, n = v();
			if (t <= 0 || t >= n.size - 1) return;
			let i = e.shiftKey ? de : ue, a = e.key === "ArrowRight" || e.key === "ArrowUp" ? i : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -i : 0;
			if (a !== 0) {
				e.preventDefault();
				let r = ne(n, t, a);
				if (r === n) return;
				y(r), b("move border");
			} else if (e.key === "Delete" || e.key === "Backspace") {
				e.preventDefault();
				let i = x(n, r(n)[t]);
				if (!i) return;
				y(i), b("remove border");
			}
		}
	}));
}
function he(e, t) {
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
function ge(e, t) {
	return 20 * e / Math.max(1, t);
}
function _e(e) {
	let t = Math.max(1, Math.ceil(3 * e)), n = new Float32Array(2 * t + 1), r = 0;
	for (let i = -t; i <= t; i++) {
		let a = Math.exp(-(i * i) / (2 * e * e));
		n[i + t] = a, r += a;
	}
	return n.map((e) => e / r);
}
function B(e, t, n, r) {
	if (!(r > .05)) return e.map((e) => Math.min(100, Math.max(0, e)));
	let i = _e(r), a = (i.length - 1) / 2, o = new Float32Array(e.length);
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
function V(e, t) {
	let n = t - 2;
	return Uint8Array.from(e, (e) => {
		let r = Math.fround(Math.fround(e * (t - 1)) / 100);
		return Math.trunc(r > 0 ? r < n ? r : n : 0);
	});
}
function ve(e, t, n) {
	let r = new Uint8ClampedArray(e.length * 4);
	return e.forEach((e, i) => {
		let a = Math.trunc(255 * Math.min(1, Math.max(0, 1 / (t - 1) * e))), o = e === n;
		r[4 * i] = o ? 255 : a, r[4 * i + 1] = o ? 255 : a, r[4 * i + 2] = o ? 0 : a, r[4 * i + 3] = 255;
	}), r;
}
function ye(e, t) {
	return e.map((e) => s(t, e));
}
var be = {
	encoding: "linear",
	primaries: "rec709"
}, xe = `${D}.`;
function H(e) {
	if (!e.photoId) return null;
	let t = {};
	for (let n of Object.keys(e.paramBag)) n.startsWith(xe) || (t[n] = e.paramBag[n]);
	return {
		photoId: e.photoId,
		params: e.previewParams ?? e.params,
		bag: t
	};
}
function U(e, t) {
	if (e.photoId !== t.photoId || e.params !== t.params) return !1;
	let n = Object.keys(e.bag);
	return n.length === Object.keys(t.bag).length && n.every((n) => Object.hasOwn(t.bag, n) && e.bag[n] === t.bag[n]);
}
var W = (e, t) => Math.max(e, t);
function Se(e, t, n) {
	let r = he(t, 320);
	return {
		photoId: e,
		frame: r,
		sigma: ge(W(r.width, r.height), n)
	};
}
function Ce(e, t) {
	let n = e.sourceSize;
	return W(n.fullWidth, n.fullHeight) || W(n.width, n.height) || W(t.width, t.height);
}
function we(e) {
	let t = e.throttleMs ?? 150, n = !1, r = !1, i = !1, a = null, o = -Infinity, s = null, c = e.develop.getState(), l = !1, u = (t, n) => {
		s = n, e.publish(t);
	}, d = (e) => {
		let t = H(e), n = H(c);
		return e.paramBag !== c.paramBag && !!t && !!n && U(t, n);
	}, f = () => {
		a = null;
		let t = e.develop.getState(), d = H(t);
		if (n || !d || !l && s && U(s, d)) return;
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
	let n = I.develop.renderPhotoFloatFrame;
	return n ? n(e, t, {
		paramBag: P(),
		space: be,
		point: "pre-output"
	}) : Promise.resolve(null);
}
var G = null, K = /* @__PURE__ */ new Set();
function q(e) {
	G = e;
	for (let e of K) e();
}
var J = 0, Y = null;
function Ee() {
	return F.useEffect(() => (J++ === 0 && (Y = we({
		develop: I.stores.useDevelopStore,
		capture: Te,
		publish: q
	})), () => {
		--J > 0 || (Y?.(), Y = null, q(null));
	}), []), F.useSyncExternalStore((e) => (K.add(e), () => void K.delete(e)), () => G);
}
//#endregion
//#region src/ZonePreview.tsx
var De = 220;
function Oe(e) {
	let { useEffect: t, useMemo: n, useRef: r } = F, { params: a, zone: o, output: s } = e, c = Ee(), l = r(null), u = a.zones.join(","), d = n(() => {
		if (!c) return null;
		let { L: e, width: t, height: n } = c.frame;
		return V(B(e, t, n, c.sigma), a.size);
	}, [c, a.size]), f = n(() => {
		if (!c) return null;
		let { L: e, width: t, height: n } = c.frame;
		return V(B(ye(e, i(a)), t, n, c.sigma), a.size);
	}, [
		c,
		a.size,
		u
	]), p = s ? f : d;
	return t(() => {
		let e = l.current;
		if (!e || !c || !p) return;
		let { width: t, height: n } = c.frame;
		e.width = t, e.height = n;
		let r = e.getContext("2d");
		r && r.putImageData(new ImageData(ve(p, a.size, o), t, n), 0, 0);
	}), c ? /* @__PURE__ */ F.createElement("canvas", {
		ref: l,
		"aria-label": "Zone preview",
		"data-zones": s ? "output" : "input",
		"data-zone": String(o),
		width: c.frame.width,
		height: c.frame.height,
		style: {
			display: "block",
			margin: "0 auto",
			maxWidth: "100%",
			maxHeight: De,
			border: `1px solid ${I.ui.tokens.borderSubtle}`
		}
	}) : /* @__PURE__ */ F.createElement("div", { style: {
		padding: "24px 0",
		textAlign: "center",
		fontSize: 11,
		color: I.ui.tokens.textMuted
	} }, "The zones appear here once the photo has rendered.");
}
//#endregion
//#region src/Panel.tsx
function X() {
	let { useState: e } = F, { Slider: t } = I.components, { Stack: n } = I.ui, r = I.develop.useParamScope(), i = N(r.getParams()), [a, o] = e(null), [s, c] = e(!1);
	return /* @__PURE__ */ F.createElement(n, {
		gap: 6,
		style: { padding: 8 }
	}, r.maskId === null ? /* @__PURE__ */ F.createElement(Oe, {
		params: i,
		zone: a ? a.zone : -1,
		output: s
	}) : null, /* @__PURE__ */ F.createElement(me, {
		params: i,
		onHover: (e) => {
			o(e), e && c(e.upper);
		}
	}), /* @__PURE__ */ F.createElement(t, {
		label: "Zones",
		value: i.size,
		min: 4,
		max: 24,
		step: 1,
		defaultValue: 10,
		onChange: (e) => r.setParams(M(w(N(r.getParams()), e))),
		onCommit: () => r.commit("Zones number of zones")
	}));
}
//#endregion
//#region src/stage.ts
function Z(e) {
	let t = e.toPrecision(10);
	return t.includes("e") ? e.toFixed(12) : t;
}
function Q(e) {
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
var ke = Z(f), Ae = Z(m), je = Z(p), Me = `vec3(${c.map(Z).join(", ")})`, Ne = `
vec3 zsDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
vec3 zsEncode(vec3 x) {
  vec3 a = abs(x);
  return sign(x) * mix(a * 12.92, 1.055 * pow(a, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, a));
}
float zsF(float t) {
  return t > ${ke} ? pow(t, 1.0 / 3.0) : (${je} * t + 16.0) / 116.0;
}
float zsFInv(float f) {
  return f > ${Ae} ? f * f * f : (116.0 * f - 16.0) / ${je};
}
vec3 zsLab(vec3 rgb) {
  const mat3 toXyz = ${Q(l)};
  vec3 r = (toXyz * rgb) / ${Me};
  vec3 f = vec3(zsF(r.x), zsF(r.y), zsF(r.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 zsRgb(vec3 lab) {
  const mat3 toRgb = ${Q(d)};
  float fy = (lab.x + 16.0) / 116.0;
  float fx = lab.y / 500.0 + fy;
  float fz = fy - lab.z / 200.0;
  return toRgb * (vec3(zsFInv(fx), zsFInv(fy), zsFInv(fz)) * ${Me});
}
`, Pe = "\n{\n  if (active != 0) {\n    vec3 zsPix = zsLab(zsDecode(c));\n    float zsTop = float(clamp(size, 4, 24) - 2);\n    float zsV = zsPix.x * rzscale;\n    int zsZone = int(zsV > 0.0 ? (zsV < zsTop ? zsV : zsTop) : 0.0);\n    vec4 zsRow = zoneMap[zsZone / 2];\n    vec2 zsLine = (zsZone & 1) == 0 ? zsRow.xy : zsRow.zw;\n    float zsGain = (zsZone > 0 ? zsLine.y / zsPix.x : 0.0) + zsLine.x;\n    c = zsEncode(zsRgb(zsPix * zsGain));\n  }\n}\n", Fe = {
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
}, Ie = {
	size: "zones",
	zones: "zone borders",
	active: "active",
	rzscale: "zone scale",
	zoneMap: "zone lines"
};
function Le() {
	let e = M(t);
	return O.map((t) => {
		let n = e[k(t)], r = Ie[t], i = Fe[t];
		return i ? {
			key: t,
			glslType: i.glslType,
			default: n,
			label: r,
			range: i.range
		} : {
			key: t,
			glslType: "vec4",
			length: t === "zones" ? A : j,
			default: n,
			label: r
		};
	});
}
function Re() {
	return {
		id: D,
		name: "Zones",
		phase: "display-adjust",
		priority: 99,
		space: { encoding: "perceptual" },
		glsl: Pe,
		helpers: Ne,
		uniforms: Le(),
		presetScope: "global",
		mask: { maskable: !0 },
		dormantWhen: { active: 0 },
		after: ["tone-levels.levels"]
	};
}
//#endregion
//#region src/index.tsx
var ze = `${E}.panel`, $ = null;
function Be() {
	let e = I.stores.useDevelopStore.getState();
	e.setDynParams(P()), e.commitEdit("Zones reset");
}
function Ve(e) {
	le(e), $ = e, e.registerProcessingStage(Re()), e.registerPanel({
		id: ze,
		title: "Zones",
		component: X,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: Be,
		mask: {
			component: X,
			owns: O.map(k)
		}
	});
}
function He() {
	let e = $;
	if (e) {
		$ = null;
		try {
			e.unregisterProcessingStage(D);
		} catch (e) {
			console.warn("[zones] deactivate failed:", e);
		}
	}
}
//#endregion
export { ze as PANEL_ID, Ve as activate, He as deactivate };

//# sourceMappingURL=index.js.map