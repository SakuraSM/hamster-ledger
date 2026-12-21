import { AtlasGlass } from "./AtlasGlass";
import { MIN_TOUCH_TARGET } from "../constants";
import { useState, type ReactNode } from "react";
import { Modal, View, Keyboard, Pressable, ScrollView } from "react-native";
import { Appbar, Button, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { SystemBars } from "./SystemBars";
import { Screen } from "./Screen";
import { useSystemFontScale } from "../hooks/useSystemFontScale";
interface FormSheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  action?: ReactNode;
  bottomSheet?: boolean;
  closeLabel?: string;
  hasUnsavedChanges?: boolean;
}
export function FormSheet({
  title,
  onClose,
  children,
  footer,
  action,
  bottomSheet = false,
  closeLabel,
  hasUnsavedChanges = false,
}: FormSheetProps): React.JSX.Element {
  const theme = useTheme();
  const [discarding, setDiscarding] = useState(false);
  const fontScale = useSystemFontScale();
  function requestClose(): void {
    if (Keyboard.isVisible()) {
      Keyboard.dismiss();
      return;
    }
    if (!hasUnsavedChanges) {
      onClose();
      return;
    }
    setDiscarding(true);
  }
  const confirmation = discarding && (
    <ConfirmSheet
      title="放弃未保存的修改？"
      message="返回后将丢弃本次输入，已保存的账单不受影响。"
      cancelLabel="继续编辑"
      actionLabel="放弃修改"
      destructive
      onCancel={() => setDiscarding(false)}
      onConfirm={() => {
        setDiscarding(false);
        onClose();
      }}
    />
  );
  if (bottomSheet) {
    return (
      <Modal
        visible
        transparent
        animationType={theme.animation.scale === 0 ? "none" : "fade"}
        onRequestClose={requestClose}
        statusBarTranslucent
        navigationBarTranslucent
      >
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "#18102361",
          }}
        >
          <Pressable
            style={{ flex: 1 }}
            onPress={requestClose}
            accessible={false}
          />
          <SafeAreaView
            edges={["bottom", "left", "right"]}
            style={{
              maxHeight: "88%",
              backgroundColor: theme.colors.surface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
            }}
          >
            <View
              accessible={false}
              style={{
                alignSelf: "center",
                height: 4,
                width: 38,
                marginTop: 7,
                marginBottom: 5,
                borderRadius: 2,
                backgroundColor: theme.colors.outlineVariant,
              }}
            />
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingLeft: 17,
                paddingRight: 6,
              }}
            >
              <Text
                accessibilityRole="header"
                variant="titleLarge"
                style={{ flex: 1 }}
              >
                {title}
              </Text>
              <Appbar.Action
                icon="close"
                style={{ width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET }}
                onPress={requestClose}
                accessibilityLabel={closeLabel ?? "关闭" + title}
              />
            </View>
            <ScrollView
              style={{ flexShrink: 1 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                paddingHorizontal: 16,
                paddingBottom: 16,
                gap: 12,
              }}
            >
              {children}
            </ScrollView>
            {footer && (
              <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
                {footer}
              </View>
            )}
            {confirmation}
          </SafeAreaView>
        </View>
      </Modal>
    );
  }
  return (
    <Modal
      visible
      animationType={theme.animation.scale === 0 ? "none" : "slide"}
      onRequestClose={requestClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <SystemBars isDark={theme.dark} />
      <SafeAreaView
        style={{ flex: 1, backgroundColor: theme.colors.background }}
      >
        <AtlasGlass>
          <Appbar.Header
            key={fontScale}
            mode="small"
            statusBarHeight={0}
            style={{ backgroundColor: "transparent", height: 56 }}
          >
            <Appbar.Action
              style={{ width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET }}
              icon="arrow-left"
              onPress={requestClose}
              accessibilityLabel="返回"
            />
            <Appbar.Content
              title={title}
              titleStyle={{
                textAlign: "center",
                fontWeight: "700",
                fontSize: 18,
              }}
            />
            <View style={{ minWidth: 56 }}>{action}</View>
          </Appbar.Header>
        </AtlasGlass>
        <View style={{ flex: 1 }}>
          <Screen bottomPadding={footer ? 12 : undefined}>{children}</Screen>
        </View>
        {footer && (
          <View
            style={{
              paddingHorizontal: 16,
              paddingVertical: 10,
              borderTopWidth: 1,
              borderColor: theme.colors.outlineVariant,
              backgroundColor: theme.colors.surface,
            }}
          >
            {footer}
          </View>
        )}
        {confirmation}
      </SafeAreaView>
    </Modal>
  );
}

export function ConfirmSheet({
  title,
  message,
  cancelLabel = "取消",
  actionLabel,
  destructive = false,
  onCancel,
  onConfirm,
  busy = false,
}: {
  title: string;
  message: string;
  cancelLabel?: string;
  actionLabel: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  busy?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <FormSheet
      bottomSheet
      title={title}
      onClose={() => {
        if (!busy) onCancel();
      }}
    >
      <Text style={{ color: colors.onSurfaceVariant, lineHeight: 22 }}>
        {message}
      </Text>
      <View style={{ flexDirection: "row", gap: 10, paddingTop: 8 }}>
        <Button
          mode="contained-tonal"
          style={{ flex: 1, borderRadius: 13 }}
          disabled={busy}
          contentStyle={{ minHeight: MIN_TOUCH_TARGET }}
          onPress={onCancel}
        >
          {cancelLabel}
        </Button>
        <Button
          mode="contained"
          buttonColor={destructive ? colors.error : colors.primary}
          textColor={destructive ? colors.onError : colors.onPrimary}
          style={{ flex: 1, borderRadius: 13 }}
          disabled={busy}
          loading={busy}
          contentStyle={{ minHeight: MIN_TOUCH_TARGET }}
          onPress={onConfirm}
        >
          {actionLabel}
        </Button>
      </View>
    </FormSheet>
  );
}
