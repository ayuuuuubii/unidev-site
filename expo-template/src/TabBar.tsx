/**
 * The bottom navigation. Its look was chosen by uniDev's UX library for this app (see NAV in src/config.ts):
 * floating or full width, labels always / only on the open tab / none, how the open tab is marked, and an optional
 * raised button in the middle for the app's main action.
 */
import { BlurView } from "expo-blur";
import { router, type Href } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NAV } from "./config";
import { T, alpha } from "./theme";
import { Icon } from "./ui";

export function TabBar({ active }: { active: string }) {
  const insets = useSafeAreaInsets();
  const { spec, tabs, action } = NAV;
  const items = tabs.map((t) => ({ ...t, kind: "tab" as const }));
  const all: ({ label: string; icon: string; route: string; kind: "tab" | "fab" })[] = [...items];
  if (spec.center && action) all.splice(Math.ceil(items.length / 2), 0, { ...action, kind: "fab" });
  const bottom = spec.float ? Math.max(insets.bottom, 12) : 0;

  const bar = (
    <View style={[st.row, { paddingBottom: spec.float ? 0 : Math.max(insets.bottom, 8) }]}>
      {all.map((t) => {
        if (t.kind === "fab") {
          return (
            <Pressable key="fab" onPress={() => router.push(t.route as Href)} accessibilityRole="button" accessibilityLabel={t.label} style={({ pressed }) => [st.fab, !spec.float && { marginTop: -26 }, pressed && { transform: [{ scale: 0.95 }] }]}>
              <Icon name={t.icon} size={26} color={T.onPrimary} />
            </Pressable>
          );
        }
        const on = t.route === active;
        const showLabel = spec.labels === "always" || (spec.labels === "active" && on);
        const color = on ? (spec.indicator === "fill" ? T.onPrimary : T.primary) : T.muted;
        return (
          <Pressable key={t.route} onPress={() => (on ? undefined : router.replace(t.route as Href))} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label} style={st.tab}>
            <View style={[st.mark, on && spec.indicator === "pill" && { backgroundColor: alpha(T.primary, 0.12) }, on && spec.indicator === "fill" && { backgroundColor: T.primary, flexDirection: "row", gap: 6, paddingHorizontal: 14 }]}>
              {on && spec.indicator === "line" ? <View style={st.line} /> : null}
              <Icon name={t.icon} size={22} color={color} />
              {spec.labels === "active" && on ? <Text style={[st.label, { color }]}>{t.label}</Text> : null}
            </View>
            {showLabel && spec.labels === "always" ? <Text style={[st.label, { color: on ? T.primary : T.muted }]} numberOfLines={1}>{t.label}</Text> : null}
            {on && spec.indicator === "dot" ? <View style={st.dot} /> : null}
          </Pressable>
        );
      })}
    </View>
  );

  const shell = [st.shell, spec.float ? [st.float, { bottom }] : st.full];
  if (spec.blur && Platform.OS === "ios") {
    return <BlurView intensity={60} tint={T.dark ? "dark" : "light"} style={[shell, { backgroundColor: alpha(T.surface, 0.72) }]}>{bar}</BlurView>;
  }
  return <View style={[shell, { backgroundColor: spec.blur ? alpha(T.surface, 0.97) : T.surface }]}>{bar}</View>;
}

const st = StyleSheet.create({
  shell: { position: "absolute", overflow: "visible" },
  full: { left: 0, right: 0, bottom: 0, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: T.line },
  float: { left: 16, right: 16, borderRadius: 30, overflow: "hidden", boxShadow: `0 10px 30px ${alpha(T.ink, 0.16)}` },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-around", paddingTop: 8, minHeight: 64 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3, minHeight: 48 },
  mark: { height: 34, minWidth: 54, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  label: { fontFamily: T.textSemi, fontSize: 11.5 },
  line: { position: "absolute", top: -8, width: 28, height: 3, borderRadius: 2, backgroundColor: T.primary },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: T.primary },
  fab: { width: 58, height: 58, borderRadius: 29, backgroundColor: T.primary, alignItems: "center", justifyContent: "center", boxShadow: `0 8px 20px ${alpha(T.primary, 0.4)}`, marginBottom: 6 },
});
