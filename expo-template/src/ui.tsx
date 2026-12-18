/**
 * The building blocks of this app, drawn with React Native. Every screen in app/ is a list of these blocks.
 * Colours, radii, spacing and fonts come from src/theme.ts; change them there to restyle the whole app.
 */
import { useState, type ReactNode } from "react";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, type Href } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path, Polyline, Rect } from "react-native-svg";
import { SvgXml } from "react-native-svg";
import { ICONS, SUBJECT } from "./icons";
import { LOGO, PHOTOS, SEED } from "./config";
import { T, alpha, mix } from "./theme";
import { TabBar } from "./TabBar";

export type Item = { title: string; sub?: string; meta?: string; badge?: string; icon?: string };

/* ---------- basics ---------- */

export function Icon({ name, size = 22, color = T.ink }: { name: string; size?: number; color?: string }) {
  const xml = ICONS[name] ?? ICONS[SUBJECT] ?? ICONS.grid;
  if (!xml) return <View style={{ width: size, height: size }} />;
  return <SvgXml xml={xml} width={size} height={size} color={color} />;
}

/** Goes to a screen, or back when there is nowhere given. */
export function go(to?: string) {
  if (!to) return router.canGoBack() ? router.back() : undefined;
  router.push(to as Href);
}

function Press({ onPress, style, children, label }: { onPress?: () => void; style?: StyleProp<ViewStyle>; children: ReactNode; label?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={label} style={({ pressed }) => [style, pressed && onPress ? { transform: [{ scale: 0.97 }], opacity: 0.92 } : null]}>
      {children}
    </Pressable>
  );
}

const H1 = ({ children, color = T.ink }: { children: ReactNode; color?: string }) => <Text style={[s.h1, { color }]}>{children}</Text>;
const H2 = ({ children }: { children: ReactNode }) => <Text style={s.h2}>{children}</Text>;
const H3 = ({ children, color = T.ink }: { children: ReactNode; color?: string }) => <Text style={[s.h3, { color }]} numberOfLines={2}>{children}</Text>;
const Muted = ({ children, small }: { children: ReactNode; small?: boolean }) => <Text style={[s.muted, small && s.small]} numberOfLines={3}>{children}</Text>;

/** The customer's photo for a label, else a soft two-tone picture with the subject's icon. */
let photoNext = 0;
const photoGiven = new Map<string, string>();
function photoFor(label: string) {
  if (!PHOTOS.length) return null;
  const key = label.toLowerCase().trim();
  const had = photoGiven.get(key);
  if (had) return had;
  const words = key.split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  const url = (words.length ? PHOTOS.find((u) => words.some((w) => u.toLowerCase().includes(w))) : undefined) ?? PHOTOS[photoNext++ % PHOTOS.length]!;
  photoGiven.set(key, url);
  return url;
}
export function Pic({ label, icon, style, iconSize = 34 }: { label: string; icon?: string; style?: StyleProp<ViewStyle>; iconSize?: number }) {
  const photo = photoFor(label);
  if (photo) return <Image source={{ uri: photo }} style={[{ backgroundColor: mix(T.primary, "#ffffff", 0.88), overflow: "hidden" }, style as object]} contentFit="cover" transition={200} />;
  let h = 0;
  for (let i = 0; i < label.length; i++) h = (h * 31 + label.charCodeAt(i)) >>> 0;
  h = (h + SEED) >>> 0;
  const a = h % 3 === 0 ? T.accent : T.primary;
  const b = h % 3 === 0 ? T.primary : h % 3 === 1 ? T.accent : T.surface;
  return (
    <LinearGradient colors={[mix(a, "#000000", 0.15), mix(a, T.surface, 0.45), mix(b, "#ffffff", 0.3)]} start={{ x: (h % 100) / 100, y: 0 }} end={{ x: 1 - (h % 100) / 100, y: 1 }} style={[{ alignItems: "center", justifyContent: "center", overflow: "hidden" }, style]}>
      <View style={{ opacity: 0.9 }}><Icon name={icon || SUBJECT} size={iconSize} color="#ffffff" /></View>
    </LinearGradient>
  );
}

function SectionHead({ title, right }: { title: string; right?: ReactNode }) {
  if (!title) return null;
  return <View style={s.secH}><H2>{title}</H2>{right}</View>;
}

/* ---------- the screen ---------- */

/** One screen: scrolls, keeps clear of the notch, and shows the bottom bar when `tab` names its tab. */
export function Screen({ children, hero, tab, footer }: { children: ReactNode; hero?: boolean; tab?: string; footer?: ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: T.bg }}>
      <SafeAreaView edges={hero ? [] : ["top"]} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: T.pad, paddingTop: hero ? 0 : 4, paddingBottom: (tab ? 120 : 24) + (footer ? 96 : 0), gap: T.gap }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </SafeAreaView>
      {footer ? <View style={[s.footer, { bottom: tab ? 96 : 0 }]}>{footer}</View> : null}
      {tab ? <TabBar active={tab} /> : null}
    </View>
  );
}

/* ---------- blocks ---------- */

export function AppBar({ title, left, right = [], back }: { title: string; left: "back" | "none"; right?: string[]; back?: string }) {
  return (
    <View style={s.bar}>
      {left === "back" ? <Press style={s.iconBtn} onPress={() => go(back)} label="Back"><Icon name="back" /></Press> : <View style={s.iconBtn} />}
      <Text style={s.barTitle} numberOfLines={1}>{title}</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {right.length ? right.map((r) => <Press key={r} style={s.iconBtn} onPress={() => undefined} label={r}><Icon name={r} /></Press>) : <View style={s.iconBtn} />}
      </View>
    </View>
  );
}

export function Greeting({ small, title }: { small?: string; title: string }) {
  return <View style={{ gap: 2, paddingTop: 8 }}>{small ? <Muted>{small}</Muted> : null}<H1>{title}</H1></View>;
}

export function Search({ placeholder }: { placeholder: string }) {
  const [q, setQ] = useState("");
  return (
    <View style={[s.search, T.card]}>
      <Icon name="search" size={20} color={T.muted} />
      <TextInput value={q} onChangeText={setQ} placeholder={placeholder} placeholderTextColor={T.muted} style={s.input} accessibilityLabel={placeholder} returnKeyType="search" />
      <Icon name="filter" size={18} color={T.ink} />
    </View>
  );
}

function usePick(start: number) {
  const [on, setOn] = useState(start);
  return [on, setOn] as const;
}

export function Chips({ items, active = 0 }: { items: string[]; active?: number }) {
  const [on, setOn] = usePick(active);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -T.pad }} contentInset={{ left: T.pad, right: T.pad }} contentOffset={{ x: -T.pad, y: 0 }}>
      <View style={{ width: T.pad - 8 }} />
      {items.map((c, i) => (
        <Press key={c} onPress={() => setOn(i)} style={[s.chip, i === on && s.chipOn]}><Text style={[s.chipText, i === on && { color: T.onPrimary }]}>{c}</Text></Press>
      ))}
      <View style={{ width: T.pad - 8 }} />
    </ScrollView>
  );
}

export function Segmented({ items, active = 0 }: { items: string[]; active?: number }) {
  const [on, setOn] = usePick(active);
  return (
    <View style={s.seg}>
      {items.map((c, i) => (
        <Press key={c} onPress={() => setOn(i)} style={[s.segItem, i === on && s.segOn]}><Text style={[s.segText, i === on && { color: T.ink }]}>{c}</Text></Press>
      ))}
    </View>
  );
}

export function Categories({ items }: { items: { label: string; icon: string }[] }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      {items.slice(0, 5).map((c) => (
        <Press key={c.label} style={{ alignItems: "center", gap: 6, width: 64 }} onPress={() => undefined}>
          <View style={s.catIc}><Icon name={c.icon} size={24} color={T.primary} /></View>
          <Text style={s.small} numberOfLines={1}>{c.label}</Text>
        </Press>
      ))}
    </View>
  );
}

export function Banner({ eyebrow, title, cta, icon, to }: { eyebrow?: string; title: string; cta?: string; icon?: string; to?: string }) {
  return (
    <View style={[T.card, s.banner]}>
      <View style={{ flex: 1, gap: 8, padding: 18 }}>
        {eyebrow ? <Text style={s.eyebrow}>{eyebrow}</Text> : null}
        <H3>{title}</H3>
        {cta ? <Press style={[s.btn, s.btnSm]} onPress={() => go(to)}><Text style={s.btnText}>{cta}</Text></Press> : null}
      </View>
      <Pic label={title} icon={icon} style={{ width: 120, alignSelf: "stretch" }} />
    </View>
  );
}

export function Carousel({ title, items, to }: { title?: string; items: Item[]; to?: string }) {
  return (
    <View style={{ gap: 12 }}>
      <SectionHead title={title ?? ""} right={<Icon name="right" size={18} color={T.muted} />} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={232} decelerationRate="fast" contentContainerStyle={{ gap: 12, paddingHorizontal: T.pad }} style={{ marginHorizontal: -T.pad }}>
        {items.map((it) => (
          <Press key={it.title} style={[T.card, { width: 220, overflow: "hidden" }]} onPress={() => go(to)}>
            <Pic label={it.title} icon={it.icon} style={{ height: 140 }} />
            {it.badge ? <Text style={[s.badge, { position: "absolute", top: 10, left: 10 }]}>{it.badge}</Text> : null}
            <View style={{ padding: 12, gap: 2 }}>
              <H3>{it.title}</H3>
              {it.sub ? <Muted>{it.sub}</Muted> : null}
              {it.meta ? <Text style={s.meta}>{it.meta}</Text> : null}
            </View>
          </Press>
        ))}
      </ScrollView>
    </View>
  );
}

export function List({ title, style = "plain", items, to }: { title?: string; style?: "thumb" | "plain" | "numbered"; items: Item[]; to?: string }) {
  return (
    <View style={{ gap: 12 }}>
      <SectionHead title={title ?? ""} />
      <View style={[T.card, { overflow: "hidden" }]}>
        {items.map((it, i) => (
          <Press key={`${it.title}${i}`} style={[s.row, i > 0 && s.rowLine]} onPress={() => go(to)}>
            {style === "thumb" ? <Pic label={it.title} icon={it.icon} style={s.thumb} iconSize={22} />
              : style === "numbered" ? <Text style={s.num}>{String(i + 1).padStart(2, "0")}</Text>
              : <View style={s.dot}><Icon name={it.icon || SUBJECT} size={20} color={T.primary} /></View>}
            <View style={{ flex: 1, gap: 2 }}>
              <H3>{it.title}</H3>
              {it.sub ? <Muted>{it.sub}</Muted> : null}
            </View>
            <View style={{ alignItems: "flex-end", gap: 4 }}>
              {it.meta ? <Text style={s.metaB}>{it.meta}</Text> : null}
              {it.badge ? <Text style={s.badge}>{it.badge}</Text> : null}
            </View>
          </Press>
        ))}
      </View>
    </View>
  );
}

export function Grid({ title, items, to }: { title?: string; items: Item[]; to?: string }) {
  return (
    <View style={{ gap: 12 }}>
      <SectionHead title={title ?? ""} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {items.map((it) => (
          <Press key={it.title} style={[T.card, { width: "47.5%", overflow: "hidden" }]} onPress={() => go(to)}>
            <Pic label={it.title} icon={it.icon} style={{ height: 120 }} />
            <View style={{ padding: 12, gap: 2 }}>
              <H3>{it.title}</H3>
              {it.sub ? <Muted>{it.sub}</Muted> : null}
              {it.meta ? <Text style={s.meta}>{it.meta}</Text> : null}
            </View>
          </Press>
        ))}
      </View>
    </View>
  );
}

export function Stats({ items }: { items: { label: string; value: string; note?: string }[] }) {
  return (
    <View style={{ flexDirection: "row", gap: 12 }}>
      {items.map((st, i) => (
        <View key={st.label} style={[T.card, { flex: 1, padding: 14, gap: 4 }, i === 0 && { backgroundColor: T.primary, borderColor: T.primary }]}>
          <Text style={[s.muted, i === 0 && { color: alpha(T.onPrimary, 0.8) }]}>{st.label}</Text>
          <Text style={[s.statV, i === 0 && { color: T.onPrimary }]}>{st.value}</Text>
          {st.note ? <Text style={[s.small, s.muted, i === 0 && { color: alpha(T.onPrimary, 0.8) }]}>{st.note}</Text> : null}
        </View>
      ))}
    </View>
  );
}

export function Balance({ label, value, note, actions = [] }: { label?: string; value: string; note?: string; actions?: { label: string; icon: string }[] }) {
  return (
    <LinearGradient colors={[T.primary, mix(T.primary, "#000000", 0.25)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.balance}>
      {label ? <Text style={{ color: alpha(T.onPrimary, 0.8), fontFamily: T.text }}>{label}</Text> : null}
      <Text style={[s.balV, { color: T.onPrimary }]}>{value}</Text>
      {note ? <Text style={{ color: alpha(T.onPrimary, 0.8), fontFamily: T.text, fontSize: 13 }}>{note}</Text> : null}
      {actions.length ? (
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 16 }}>
          {actions.map((a) => (
            <Press key={a.label} style={{ alignItems: "center", gap: 6, flex: 1 }} onPress={() => undefined}>
              <View style={s.balIc}><Icon name={a.icon} size={20} color={T.onPrimary} /></View>
              <Text style={{ color: T.onPrimary, fontFamily: T.textSemi, fontSize: 12.5 }}>{a.label}</Text>
            </Press>
          ))}
        </View>
      ) : null}
    </LinearGradient>
  );
}

export function Chart({ title, value, note, kind, points, labels = [] }: { title?: string; value: string; note?: string; kind: "bars" | "line"; points: number[]; labels?: string[] }) {
  const max = Math.max(...points), min = Math.min(0, ...points), span = max - min || 1;
  const w = 330, h = 110;
  const pts = points.map((p, i) => `${((i / Math.max(1, points.length - 1)) * w).toFixed(1)},${(h - ((p - min) / span) * (h - 10) - 5).toFixed(1)}`).join(" ");
  return (
    <View style={[T.card, { padding: 16, gap: 12 }]}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
        <View>{title ? <Muted>{title}</Muted> : null}<Text style={s.statV}>{value}</Text></View>
        {note ? <Muted small>{note}</Muted> : null}
      </View>
      {kind === "line" ? (
        <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
          <Polyline points={`0,${h} ${pts} ${w},${h}`} fill={alpha(T.primary, 0.16)} stroke="none" />
          <Polyline points={pts} fill="none" stroke={T.primary} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        </Svg>
      ) : (
        <View style={{ height: h, flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
          {points.map((p, i) => <View key={i} style={{ flex: 1, height: `${Math.max(6, ((p - min) / span) * 100)}%`, borderRadius: 6, backgroundColor: p === max ? T.primary : alpha(T.primary, 0.25) }} />)}
        </View>
      )}
      {labels.length ? <View style={{ flexDirection: "row", justifyContent: "space-between" }}>{labels.map((l) => <Text key={l} style={[s.small, s.muted]}>{l}</Text>)}</View> : null}
    </View>
  );
}

export function Progress({ title, percent, label, note }: { title?: string; percent: number; label?: string; note?: string }) {
  const c = 2 * Math.PI * 46;
  return (
    <View style={[T.card, { padding: 16, flexDirection: "row", alignItems: "center", gap: 16 }]}>
      <View style={{ width: 116, height: 116, alignItems: "center", justifyContent: "center" }}>
        <Svg width={116} height={116} viewBox="0 0 116 116" style={StyleSheet.absoluteFill}>
          <Circle cx={58} cy={58} r={46} fill="none" stroke={T.line} strokeWidth={12} />
          <Circle cx={58} cy={58} r={46} fill="none" stroke={T.primary} strokeWidth={12} strokeLinecap="round" strokeDasharray={`${((percent / 100) * c).toFixed(1)} ${c.toFixed(1)}`} transform="rotate(-90 58 58)" />
        </Svg>
        <Text style={s.statV}>{label || `${Math.round(percent)}%`}</Text>
      </View>
      <View style={{ flex: 1, gap: 4 }}>{title ? <H3>{title}</H3> : null}{note ? <Muted>{note}</Muted> : null}</View>
    </View>
  );
}

export function Hero({ title, badge, icon, back }: { title: string; sub?: string; badge?: string; icon?: string; back?: string }) {
  const [liked, setLiked] = useState(false);
  return (
    <View style={{ marginHorizontal: -T.pad }}>
      <Pic label={title} icon={icon} style={{ height: 340 }} iconSize={64} />
      <SafeAreaView edges={["top"]} style={s.heroTop}>
        <Press style={s.glass} onPress={() => go(back)} label="Back"><Icon name="back" /></Press>
        <Press style={s.glass} onPress={() => setLiked(!liked)} label="Save"><Icon name="heart" color={liked ? T.primary : T.ink} /></Press>
      </SafeAreaView>
      {badge ? <Text style={[s.badge, { position: "absolute", bottom: 16, left: T.pad }]}>{badge}</Text> : null}
    </View>
  );
}

export function Info({ title, sub, price, text, facts = [] }: { title: string; sub?: string; price?: string; text?: string; facts?: [string, string][] }) {
  const [n, setN] = useState(1);
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
        <View style={{ flex: 1, gap: 4 }}><H1>{title}</H1>{sub ? <Muted>{sub}</Muted> : null}</View>
        {price ? <Text style={s.price}>{price}</Text> : null}
      </View>
      {facts.length ? (
        <View style={{ flexDirection: "row", gap: 10 }}>
          {facts.map(([k, v]) => <View key={k} style={[T.card, { flex: 1, padding: 12, gap: 2 }]}><Muted small>{k}</Muted><Text style={s.metaB}>{v}</Text></View>)}
        </View>
      ) : null}
      {text ? <Text style={s.body}>{text}</Text> : null}
      {price ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Muted>Quantity</Muted>
          <View style={s.qty}>
            <Press onPress={() => setN(Math.max(1, n - 1))} style={s.qtyBtn} label="Less"><Icon name="minus" size={18} /></Press>
            <Text style={s.metaB}>{n}</Text>
            <Press onPress={() => setN(n + 1)} style={s.qtyBtn} label="More"><Icon name="plus" size={18} /></Press>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function Options({ title, items, active = 0 }: { title?: string; items: string[]; active?: number }) {
  const [on, setOn] = usePick(active);
  return (
    <View style={{ gap: 10 }}>
      {title ? <H3>{title}</H3> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {items.map((o, i) => <Press key={o} onPress={() => setOn(i)} style={[s.opt, i === on && s.optOn]}><Text style={[s.chipText, i === on && { color: T.primary }]}>{o}</Text></Press>)}
      </View>
    </View>
  );
}

export function Fields({ items }: { items: [string, string][] }) {
  return (
    <View style={{ gap: 12 }}>
      {items.map(([k, v]) => <Field key={k} label={k} value={v} />)}
    </View>
  );
}
function Field({ label, value }: { label: string; value: string }) {
  const [text, setText] = useState(value);
  return (
    <View style={[s.field, T.card]}>
      <Text style={[s.small, s.muted]}>{label}</Text>
      <TextInput value={text} onChangeText={setText} style={s.input} accessibilityLabel={label} placeholderTextColor={T.muted} />
    </View>
  );
}

export function Summary({ lines, total }: { lines: [string, string][]; total?: [string, string] }) {
  return (
    <View style={[T.card, { padding: 16, gap: 10 }]}>
      {lines.map(([k, v]) => <View key={k} style={s.sumLine}><Text style={s.muted}>{k}</Text><Text style={s.text}>{v}</Text></View>)}
      {total?.[0] ? <View style={[s.sumLine, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: T.line, paddingTop: 10 }]}><Text style={s.metaB}>{total[0]}</Text><Text style={s.statV}>{total[1]}</Text></View> : null}
    </View>
  );
}

export function MapCard({ title, sub, eta }: { title: string; sub?: string; eta?: string }) {
  return (
    <View style={{ height: 300, borderRadius: T.r2, overflow: "hidden" }}>
      <Svg width="100%" height="100%" viewBox="0 0 350 260" preserveAspectRatio="xMidYMid slice">
        <Rect width={350} height={260} fill={mix(T.primary, T.surface, 0.93)} />
        <Path d="M-10 70 Q120 40 200 110 T360 90M-10 190 Q90 150 180 200 T360 170M60 -10 Q80 120 40 270M250 -10 Q230 130 290 270" stroke={T.line} strokeWidth={14} fill="none" />
        <Path d="M70 205 C120 170 150 150 190 120 S260 70 285 60" stroke={T.primary} strokeWidth={4} fill="none" strokeDasharray="2 8" strokeLinecap="round" />
        <Circle cx={70} cy={205} r={9} fill={T.ink} />
        <Circle cx={285} cy={60} r={11} fill={T.primary} />
        <Circle cx={285} cy={60} r={4} fill={T.surface} />
      </Svg>
      <View style={[T.card, s.mapCard]}>
        <View style={{ flex: 1 }}><H3>{title}</H3>{sub ? <Muted>{sub}</Muted> : null}</View>
        {eta ? <Text style={s.eta}>{eta}</Text> : null}
      </View>
    </View>
  );
}

export function Tracker({ title, steps, current }: { title?: string; steps: { label: string; time: string }[]; current: number }) {
  return (
    <View style={[T.card, { padding: 16, gap: 14 }]}>
      {title ? <H3>{title}</H3> : null}
      {steps.map((st, i) => (
        <View key={st.label} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={[s.stepDot, i < current && { backgroundColor: T.primary, borderColor: T.primary }, i === current && { borderColor: T.primary, borderWidth: 3 }]}>
            {i < current ? <Icon name="check" size={14} color={T.onPrimary} /> : null}
          </View>
          <Text style={[s.text, { flex: 1 }, i > current && { color: T.muted }]}>{st.label}</Text>
          <Text style={[s.small, s.muted]}>{st.time}</Text>
        </View>
      ))}
    </View>
  );
}

export function Chat({ messages, placeholder }: { messages: { from: "me" | "them"; text: string }[]; placeholder: string }) {
  const [list, setList] = useState(messages);
  const [draft, setDraft] = useState("");
  const send = () => {
    if (!draft.trim()) return;
    setList([...list, { from: "me", text: draft.trim() }]);
    setDraft("");
  };
  return (
    <View style={{ gap: 8 }}>
      {list.map((m, i) => <Text key={i} style={[s.bub, m.from === "me" ? s.bubMe : s.bubThem]}>{m.text}</Text>)}
      <View style={[s.composer, T.card]}>
        <TextInput value={draft} onChangeText={setDraft} placeholder={placeholder} placeholderTextColor={T.muted} style={s.input} onSubmitEditing={send} returnKeyType="send" />
        <Press style={s.send} onPress={send} label="Send"><Icon name="send" size={18} color={T.onPrimary} /></Press>
      </View>
    </View>
  );
}

export function Schedule({ days, active = 0, slots = [] }: { days: { day: string; num: string }[]; active?: number; slots?: string[] }) {
  const [day, setDay] = usePick(active);
  const [slot, setSlot] = usePick(1);
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {days.map((d, i) => (
          <Press key={d.day + d.num} onPress={() => setDay(i)} style={[s.day, i === day && { backgroundColor: T.primary, borderColor: T.primary }]}>
            <Text style={[s.small, { color: i === day ? alpha(T.onPrimary, 0.8) : T.muted }]}>{d.day}</Text>
            <Text style={[s.metaB, i === day && { color: T.onPrimary }]}>{d.num}</Text>
          </Press>
        ))}
      </View>
      {slots.length ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {slots.map((sl, i) => <Press key={sl} onPress={() => setSlot(i)} style={[s.opt, i === slot && s.optOn]}><Text style={[s.chipText, i === slot && { color: T.primary }]}>{sl}</Text></Press>)}
        </View>
      ) : null}
    </View>
  );
}

export function Profile({ name, handle, stats = [] }: { name: string; handle?: string; stats?: [string, string][] }) {
  const ini = name.split(/\s+/).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase();
  return (
    <View style={{ alignItems: "center", gap: 6, paddingTop: 8 }}>
      <View style={s.avatar}><Text style={[s.statV, { color: T.onPrimary }]}>{ini}</Text></View>
      <H2>{name}</H2>
      {handle ? <Muted>{handle}</Muted> : null}
      {stats.length ? (
        <View style={{ flexDirection: "row", gap: 28, marginTop: 8 }}>
          {stats.map(([k, v]) => <View key={k} style={{ alignItems: "center" }}><Text style={s.statV}>{v}</Text><Text style={[s.small, s.muted]}>{k}</Text></View>)}
        </View>
      ) : null}
    </View>
  );
}

export function Settings({ items }: { items: { label: string; icon: string; value: string }[] }) {
  return (
    <View style={[T.card, { overflow: "hidden" }]}>
      {items.map((it, i) => <SettingRow key={it.label} {...it} first={i === 0} />)}
    </View>
  );
}
function SettingRow({ label, icon, value, first }: { label: string; icon: string; value: string; first: boolean }) {
  const isSwitch = /^(on|off|true|false)$/i.test(value);
  const [on, setOn] = useState(/^(on|true)$/i.test(value));
  return (
    <Press style={[s.row, !first && s.rowLine]} onPress={isSwitch ? () => setOn(!on) : () => undefined}>
      <View style={s.dot}><Icon name={icon || "settings"} size={20} color={T.primary} /></View>
      <Text style={[s.h3, { flex: 1 }]}>{label}</Text>
      {isSwitch ? <Switch value={on} onValueChange={setOn} trackColor={{ true: T.primary, false: T.line }} accessibilityLabel={label} />
        : <>{value ? <Text style={[s.small, s.muted]}>{value}</Text> : null}<Icon name="right" size={18} color={T.muted} /></>}
    </Press>
  );
}

export function Feed({ items }: { items: { author: string; text: string; meta?: string }[] }) {
  return (
    <View style={{ gap: 18 }}>
      {items.map((p, i) => (
        <View key={i} style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={[s.avatar, { width: 36, height: 36 }]}><Text style={{ color: T.onPrimary, fontFamily: T.textBold }}>{p.author.slice(0, 1).toUpperCase()}</Text></View>
            <Text style={[s.metaB, { flex: 1 }]}>{p.author}</Text>
            {p.meta ? <Text style={[s.small, s.muted]}>{p.meta}</Text> : null}
          </View>
          <Pic label={p.text} style={{ height: 220, borderRadius: T.r2 }} />
          <Text style={s.body}>{p.text}</Text>
        </View>
      ))}
    </View>
  );
}

export function Player({ title, sub, progress }: { title: string; sub?: string; progress: number }) {
  const [playing, setPlaying] = useState(false);
  return (
    <View style={{ alignItems: "center", gap: 10 }}>
      <Pic label={title} icon="music" style={{ width: "100%", aspectRatio: 1, borderRadius: T.r3 }} iconSize={64} />
      <H2>{title}</H2>
      {sub ? <Muted>{sub}</Muted> : null}
      <View style={s.pbar}><View style={{ width: `${progress}%`, height: "100%", backgroundColor: T.primary, borderRadius: 3 }} /></View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 36 }}>
        <Icon name="back" size={26} />
        <Press style={s.pplay} onPress={() => setPlaying(!playing)} label={playing ? "Pause" : "Play"}><Icon name="play" size={28} color={T.onPrimary} /></Press>
        <Icon name="right" size={26} />
      </View>
    </View>
  );
}

export function Toggles({ title, items }: { title?: string; items: { label: string; sub?: string; on: boolean }[] }) {
  return (
    <View style={{ gap: 12 }}>
      <SectionHead title={title ?? ""} />
      <View style={[T.card, { overflow: "hidden" }]}>
        {items.map((it, i) => <ToggleRow key={it.label} {...it} first={i === 0} />)}
      </View>
    </View>
  );
}
function ToggleRow({ label, sub, on, first }: { label: string; sub?: string; on: boolean; first: boolean }) {
  const [v, setV] = useState(on);
  return (
    <View style={[s.row, !first && s.rowLine]}>
      <View style={{ flex: 1, gap: 2 }}><H3>{label}</H3>{sub ? <Muted>{sub}</Muted> : null}</View>
      <Switch value={v} onValueChange={setV} trackColor={{ true: T.primary, false: T.line }} accessibilityLabel={label} />
    </View>
  );
}

export function Addons({ title, items }: { title?: string; items: { label: string; price?: string }[] }) {
  const [picked, setPicked] = useState<string[]>([]);
  const flip = (l: string) => setPicked(picked.includes(l) ? picked.filter((x) => x !== l) : [...picked, l]);
  return (
    <View style={{ gap: 12 }}>
      <SectionHead title={title ?? ""} right={<Muted small>Optional</Muted>} />
      <View style={[T.card, { overflow: "hidden" }]}>
        {items.map((it, i) => {
          const on = picked.includes(it.label);
          return (
            <Press key={it.label} style={[s.row, i > 0 && s.rowLine]} onPress={() => flip(it.label)}>
              <View style={[s.tick, on && { backgroundColor: T.primary, borderColor: T.primary }]}>{on ? <Icon name="check" size={14} color={T.onPrimary} /> : null}</View>
              <Text style={[s.h3, { flex: 1 }]}>{it.label}</Text>
              {it.price ? <Text style={[s.small, s.muted]}>{it.price}</Text> : null}
            </Press>
          );
        })}
      </View>
    </View>
  );
}

/** The main action at the bottom of a screen. */
export function Cta({ label, note, to }: { label: string; note?: string; to?: string }) {
  return (
    <View style={s.ctaBar}>
      {note ? <Text style={[s.metaB, { flex: 1 }]} numberOfLines={2}>{note}</Text> : null}
      <Press style={[s.btn, note ? { flexShrink: 0, paddingHorizontal: 28 } : { flex: 1 }]} onPress={() => go(to)}><Text style={s.btnText} numberOfLines={1}>{label}</Text></Press>
    </View>
  );
}

/** The first screen: a big picture, the promise and the way in. */
export function Welcome({ eyebrow, title, text, cta, secondary, icon, to }: { eyebrow?: string; title: string; text?: string; cta: string; secondary?: string; icon?: string; to?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: T.bg }}>
      <Pic label={title} icon={icon} style={{ flex: 1 }} iconSize={72} />
      <SafeAreaView edges={["bottom"]} style={s.welcome}>
        {LOGO ? <Image source={{ uri: LOGO }} style={{ width: 120, height: 36 }} contentFit="contain" /> : null}
        {eyebrow ? <Text style={[s.eyebrow, { color: T.primary }]}>{eyebrow}</Text> : null}
        <H1>{title}</H1>
        {text ? <Text style={s.body}>{text}</Text> : null}
        <Press style={[s.btn, { marginTop: 8 }]} onPress={() => router.replace((to || "/") as Href)}><Text style={s.btnText}>{cta}</Text></Press>
        {secondary ? <Press style={{ alignItems: "center", padding: 10 }} onPress={() => router.replace((to || "/") as Href)}><Text style={[s.text, { fontFamily: T.textSemi }]}>{secondary}</Text></Press> : null}
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  h1: { fontFamily: T.display, fontSize: 30, letterSpacing: -0.6, lineHeight: 35 },
  h2: { fontFamily: T.display, fontSize: 20, letterSpacing: -0.4, color: T.ink },
  h3: { fontFamily: T.textSemi, fontSize: 15.5, color: T.ink },
  text: { fontFamily: T.text, fontSize: 15, color: T.ink },
  body: { fontFamily: T.text, fontSize: 15, lineHeight: 22, color: T.ink },
  muted: { fontFamily: T.text, fontSize: 14, color: T.muted },
  small: { fontFamily: T.text, fontSize: 12.5, color: T.ink },
  meta: { fontFamily: T.textSemi, fontSize: 13, color: T.primary, marginTop: 4 },
  metaB: { fontFamily: T.textBold, fontSize: 15, color: T.ink },
  statV: { fontFamily: T.display, fontSize: 22, color: T.ink, letterSpacing: -0.4 },
  price: { fontFamily: T.display, fontSize: 22, color: T.primary },
  eyebrow: { fontFamily: T.textBold, fontSize: 12, letterSpacing: 1, textTransform: "uppercase", color: T.muted },
  secH: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  bar: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  barTitle: { position: "absolute", left: 56, right: 56, textAlign: "center", fontFamily: T.display, fontSize: 17, color: T.ink },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  search: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, height: 50 },
  input: { flex: 1, fontFamily: T.text, fontSize: 15, color: T.ink, paddingVertical: 6 },
  chip: { paddingHorizontal: 16, height: 38, borderRadius: 19, borderWidth: 1, borderColor: T.line, backgroundColor: T.surface, justifyContent: "center" },
  chipOn: { backgroundColor: T.primary, borderColor: T.primary },
  chipText: { fontFamily: T.textSemi, fontSize: 14, color: T.ink },
  seg: { flexDirection: "row", backgroundColor: alpha(T.ink, 0.06), borderRadius: T.r2, padding: 4 },
  segItem: { flex: 1, height: 36, alignItems: "center", justifyContent: "center", borderRadius: T.r2 - 4 },
  segOn: { backgroundColor: T.surface, boxShadow: `0 1px 4px ${alpha(T.ink, 0.12)}` },
  segText: { fontFamily: T.textSemi, fontSize: 14, color: T.muted },
  catIc: { width: 56, height: 56, borderRadius: 28, backgroundColor: alpha(T.primary, 0.1), alignItems: "center", justifyContent: "center" },
  banner: { flexDirection: "row", overflow: "hidden", minHeight: 140 },
  btn: { height: 52, borderRadius: Math.min(T.r3, 26), backgroundColor: T.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  btnSm: { height: 36, alignSelf: "flex-start", paddingHorizontal: 14 },
  btnText: { fontFamily: T.textBold, fontSize: 15.5, color: T.onPrimary },
  badge: { alignSelf: "flex-start", overflow: "hidden", paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, backgroundColor: T.accent, color: "#ffffff", fontFamily: T.textBold, fontSize: 11.5 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  rowLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: T.line },
  thumb: { width: 56, height: 56, borderRadius: T.r1 },
  num: { width: 32, fontFamily: T.display, fontSize: 18, color: T.primary },
  dot: { width: 40, height: 40, borderRadius: 20, backgroundColor: alpha(T.primary, 0.1), alignItems: "center", justifyContent: "center" },
  balance: { borderRadius: T.r3, padding: 20, gap: 4 },
  balV: { fontFamily: T.display, fontSize: 36, letterSpacing: -1 },
  balIc: { width: 46, height: 46, borderRadius: 23, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  heroTop: { position: "absolute", left: T.pad, right: T.pad, top: 0, flexDirection: "row", justifyContent: "space-between", paddingTop: 8 },
  glass: { width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.86)", alignItems: "center", justifyContent: "center", marginTop: 8 },
  qty: { flexDirection: "row", alignItems: "center", gap: 14, borderWidth: 1, borderColor: T.line, borderRadius: 22, padding: 4 },
  qtyBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: alpha(T.ink, 0.05) },
  opt: { paddingHorizontal: 16, height: 42, borderRadius: T.r1, borderWidth: 1.5, borderColor: T.line, justifyContent: "center", backgroundColor: T.surface },
  optOn: { borderColor: T.primary, backgroundColor: alpha(T.primary, 0.08) },
  field: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 6 },
  sumLine: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  mapCard: { position: "absolute", left: 12, right: 12, bottom: 12, flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  eta: { fontFamily: T.textBold, fontSize: 14, color: T.onPrimary, backgroundColor: T.primary, overflow: "hidden", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14 },
  stepDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: T.line, alignItems: "center", justifyContent: "center" },
  bub: { maxWidth: "80%", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, overflow: "hidden", fontFamily: T.text, fontSize: 15 },
  bubMe: { alignSelf: "flex-end", backgroundColor: T.primary, color: T.onPrimary, borderBottomRightRadius: 6 },
  bubThem: { alignSelf: "flex-start", backgroundColor: T.surface, color: T.ink, borderBottomLeftRadius: 6, borderWidth: 1, borderColor: T.line },
  composer: { flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 14, padding: 6, marginTop: 8 },
  send: { width: 40, height: 40, borderRadius: 20, backgroundColor: T.primary, alignItems: "center", justifyContent: "center" },
  day: { width: 46, paddingVertical: 10, borderRadius: T.r2, borderWidth: 1, borderColor: T.line, alignItems: "center", gap: 2, backgroundColor: T.surface },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: T.primary, alignItems: "center", justifyContent: "center" },
  pbar: { width: "100%", height: 6, borderRadius: 3, backgroundColor: T.line, marginTop: 8 },
  pplay: { width: 68, height: 68, borderRadius: 34, backgroundColor: T.primary, alignItems: "center", justifyContent: "center" },
  tick: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: T.line, alignItems: "center", justifyContent: "center" },
  footer: { position: "absolute", left: 0, right: 0, paddingHorizontal: T.pad, paddingTop: 12, paddingBottom: 28, backgroundColor: T.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: T.line },
  ctaBar: { flexDirection: "row", alignItems: "center", gap: 14 },
  welcome: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 12, gap: 10, backgroundColor: T.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -28 },
});
