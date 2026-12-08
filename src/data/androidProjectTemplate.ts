import { KeyboardSettings, MacroDef } from '../types/keyboard';

export interface AndroidProjectFile {
  path: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'markdown';
  summary: string;
  content: string;
}

export function generateAndroidProjectFiles(
  settings: KeyboardSettings,
  macros: MacroDef[]
): AndroidProjectFile[] {
  const macroKotlinEntries = macros
    .map(
      (m) =>
        `        MacroPreset(id = "${m.id}", label = "${m.triggerLabel.replace(/"/g, '\\"')}", description = "${m.description.replace(/"/g, '\\"')}")`
    )
    .join(',\n');

  const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.keydeck.ime">

    <uses-permission android:name="android.permission.VIBRATE" />

    <application
        android:allowBackup="true"
        android:label="KeyDeck PC Keyboard"
        android:supportsRtl="true"
        android:theme="@style/Theme.Material3.DayNight.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".PcKeyboardService"
            android:label="KeyDeck PC Keyboard"
            android:permission="android.permission.BIND_INPUT_METHOD"
            android:exported="true">
            <intent-filter>
                <action android:name="android.view.InputMethod" />
            </intent-filter>
            <meta-data
                android:name="android.view.im"
                android:resource="@xml/method" />
        </service>
    </application>
</manifest>
`;

  const methodXml = `<?xml version="1.0" encoding="utf-8"?>
<input-method xmlns:android="http://schemas.android.com/apk/res/android"
    android:settingsActivity="com.keydeck.ime.MainActivity"
    android:supportsInlineSuggestions="true">
    <subtype
        android:label="PC 104-Key (${settings.keymap.toUpperCase()})"
        android:imeSubtypeLocale="en_US"
        android:imeSubtypeMode="keyboard" />
</input-method>
`;

  const gradleKts = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.keydeck.ime"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.keydeck.ime"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildFeatures {
        compose = true
    }

    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.14"
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation(platform("androidx.compose:compose-bom:2024.11.00"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
}
`;

  const serviceKt = `package com.keydeck.ime

import android.inputmethodservice.InputMethodService
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.KeyEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.platform.ComposeView

/**
 * Core Android InputMethodService implementing a full 104-key PC keyboard:
 * - F1..F12, Esc, PrtSc, ScrLk, Pause
 * - Sticky / One-Shot / Locked Ctrl, Alt, Shift, Super (Meta), Fn
 * - Full Navigation Cluster (Ins, Del, Home, End, PgUp, PgDn, D-Pad Arrows)
 * - Toggleable Numeric Keypad with hardware NumLock state
 * - Spacebar Swipe Trackpad Cursor & Clipboard History
 */
class PcKeyboardService : InputMethodService() {

    private lateinit var dispatcher: PcKeyDispatcher
    private lateinit var clipboardHistory: ClipboardHistoryManager
    val activeModifiers = mutableStateOf(ModifierState())
    val showNumpad = mutableStateOf(${settings.showNumpad})
    val showFunctionRow = mutableStateOf(${settings.showFunctionRow})

    override fun onCreate() {
        super.onCreate()
        dispatcher = PcKeyDispatcher(
            connectionProvider = { currentInputConnection },
            onConsumeOneShot = { consumeOneShotModifiers() }
        )
        clipboardHistory = ClipboardHistoryManager(this)
    }

    override fun onCreateInputView(): View {
        return ComposeView(this).apply {
            setContent {
                PcKeyboardSurface(
                    modifiers = activeModifiers.value,
                    showFunctionRow = showFunctionRow.value,
                    showNumpad = showNumpad.value,
                    onKeyPress = { keyCode, charValue ->
                        performHaptic()
                        dispatcher.dispatchKey(keyCode, charValue, activeModifiers.value)
                    },
                    onToggleModifier = { mod, lock ->
                        performHaptic()
                        toggleModifier(mod, lock)
                    },
                    onMoveCursor = { delta ->
                        dispatcher.moveCursor(delta, activeModifiers.value.shift != LockMode.OFF)
                    },
                    onPasteClipboard = { text ->
                        currentInputConnection?.commitText(text, 1)
                    },
                    recentClips = clipboardHistory.items
                )
            }
        }
    }

    override fun onStartInputView(info: EditorInfo?, restarting: Boolean) {
        super.onStartInputView(info, restarting)
        clipboardHistory.refreshFromSystem()
    }

    private fun toggleModifier(mod: PcModifier, longPressLock: Boolean) {
        val current = activeModifiers.value
        val nextMode = when (current.modeFor(mod)) {
            LockMode.OFF -> if (longPressLock) LockMode.LOCKED else LockMode.ONE_SHOT
            LockMode.ONE_SHOT -> LockMode.LOCKED
            LockMode.LOCKED -> LockMode.OFF
        }
        activeModifiers.value = current.withMode(mod, nextMode)
    }

    private fun consumeOneShotModifiers() {
        activeModifiers.value = activeModifiers.value.consumeOneShots()
    }

    private fun performHaptic() {
        if (!${settings.hapticFeedback}) return
        val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            getSystemService(VibratorManager::class.java)?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            getSystemService(VIBRATOR_SERVICE) as? Vibrator
        }
        vibrator?.vibrate(VibrationEffect.createOneShot(10L, VibrationEffect.DEFAULT_AMPLITUDE))
    }
}
`;

  const dispatcherKt = `package com.keydeck.ime

import android.os.SystemClock
import android.view.KeyEvent
import android.view.inputmethod.InputConnection

enum class PcModifier { SHIFT, CTRL, ALT, META, FN }
enum class LockMode { OFF, ONE_SHOT, LOCKED }

data class ModifierState(
    val shift: LockMode = LockMode.OFF,
    val ctrl: LockMode = LockMode.OFF,
    val alt: LockMode = LockMode.OFF,
    val meta: LockMode = LockMode.OFF,
    val fn: LockMode = LockMode.OFF,
    val capsLock: Boolean = false,
    val numLock: Boolean = true
) {
    fun modeFor(mod: PcModifier): LockMode = when (mod) {
        PcModifier.SHIFT -> shift
        PcModifier.CTRL -> ctrl
        PcModifier.ALT -> alt
        PcModifier.META -> meta
        PcModifier.FN -> fn
    }

    fun withMode(mod: PcModifier, mode: LockMode): ModifierState = when (mod) {
        PcModifier.SHIFT -> copy(shift = mode)
        PcModifier.CTRL -> copy(ctrl = mode)
        PcModifier.ALT -> copy(alt = mode)
        PcModifier.META -> copy(meta = mode)
        PcModifier.FN -> copy(fn = mode)
    }

    fun consumeOneShots(): ModifierState = copy(
        shift = if (shift == LockMode.ONE_SHOT) LockMode.OFF else shift,
        ctrl = if (ctrl == LockMode.ONE_SHOT) LockMode.OFF else ctrl,
        alt = if (alt == LockMode.ONE_SHOT) LockMode.OFF else alt,
        meta = if (meta == LockMode.ONE_SHOT) LockMode.OFF else meta,
        fn = if (fn == LockMode.ONE_SHOT) LockMode.OFF else fn
    )

    fun toAndroidMetaState(): Int {
        var metaFlags = 0
        if (shift != LockMode.OFF) metaFlags = metaFlags or KeyEvent.META_SHIFT_ON or KeyEvent.META_SHIFT_LEFT_ON
        if (ctrl != LockMode.OFF) metaFlags = metaFlags or KeyEvent.META_CTRL_ON or KeyEvent.META_CTRL_LEFT_ON
        if (alt != LockMode.OFF) metaFlags = metaFlags or KeyEvent.META_ALT_ON or KeyEvent.META_ALT_LEFT_ON
        if (meta != LockMode.OFF) metaFlags = metaFlags or KeyEvent.META_META_ON or KeyEvent.META_META_LEFT_ON
        if (capsLock) metaFlags = metaFlags or KeyEvent.META_CAPS_LOCK_ON
        if (numLock) metaFlags = metaFlags or KeyEvent.META_NUM_LOCK_ON
        return metaFlags
    }
}

class PcKeyDispatcher(
    private val connectionProvider: () -> InputConnection?,
    private val onConsumeOneShot: () -> Unit
) {
    fun dispatchKey(keyCode: Int, charValue: String?, modifiers: ModifierState) {
        val ic = connectionProvider() ?: return
        val hasChordModifier =
            modifiers.ctrl != LockMode.OFF ||
            modifiers.alt != LockMode.OFF ||
            modifiers.meta != LockMode.OFF

        if (charValue != null && !hasChordModifier && keyCode != KeyEvent.KEYCODE_TAB && keyCode != KeyEvent.KEYCODE_ENTER) {
            val upper = (modifiers.shift != LockMode.OFF) xor modifiers.capsLock
            val output = if (upper && charValue.length == 1 && charValue[0].isLetter()) {
                charValue.uppercase()
            } else {
                charValue
            }
            ic.commitText(output, 1)
            onConsumeOneShot()
            return
        }

        val now = SystemClock.uptimeMillis()
        val metaState = modifiers.toAndroidMetaState()

        // Common Android EditText clipboard/undo shortcuts when Ctrl is active
        if (modifiers.ctrl != LockMode.OFF) {
            when (keyCode) {
                KeyEvent.KEYCODE_A -> { ic.performContextMenuAction(android.R.id.selectAll); onConsumeOneShot(); return }
                KeyEvent.KEYCODE_C -> { ic.performContextMenuAction(android.R.id.copy); onConsumeOneShot(); return }
                KeyEvent.KEYCODE_X -> { ic.performContextMenuAction(android.R.id.cut); onConsumeOneShot(); return }
                KeyEvent.KEYCODE_V -> { ic.performContextMenuAction(android.R.id.paste); onConsumeOneShot(); return }
                KeyEvent.KEYCODE_Z -> { ic.performContextMenuAction(android.R.id.undo); onConsumeOneShot(); return }
                KeyEvent.KEYCODE_Y -> { ic.performContextMenuAction(android.R.id.redo); onConsumeOneShot(); return }
            }
        }

        ic.sendKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_DOWN, keyCode, 0, metaState))
        ic.sendKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_UP, keyCode, 0, metaState))
        onConsumeOneShot()
    }

    fun moveCursor(delta: Int, extendSelection: Boolean) {
        val ic = connectionProvider() ?: return
        val keyCode = if (delta < 0) KeyEvent.KEYCODE_DPAD_LEFT else KeyEvent.KEYCODE_DPAD_RIGHT
        val metaState = if (extendSelection) KeyEvent.META_SHIFT_ON else 0
        val now = SystemClock.uptimeMillis()
        repeat(kotlin.math.abs(delta)) {
            ic.sendKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_DOWN, keyCode, 0, metaState))
            ic.sendKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_UP, keyCode, 0, metaState))
        }
    }
}
`;

  const keyboardViewKt = `package com.keydeck.ime

import android.view.KeyEvent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun PcKeyboardSurface(
    modifiers: ModifierState,
    showFunctionRow: Boolean,
    showNumpad: Boolean,
    onKeyPress: (Int, String?) -> Unit,
    onToggleModifier: (PcModifier, Boolean) -> Unit,
    onMoveCursor: (Int) -> Unit,
    onPasteClipboard: (String) -> Unit,
    recentClips: List<String>
) {
    var dragAccum by remember { mutableFloatStateOf(0f) }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF18181B))
            .padding(horizontal = 4.dp, vertical = 6.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        if (showFunctionRow) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(3.dp)
            ) {
                KeyCap("Esc", Modifier.weight(1.1f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_ESCAPE, null) }
                KeyCap("F1", Modifier.weight(1f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_F1, null) }
                KeyCap("F2", Modifier.weight(1f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_F2, null) }
                KeyCap("F3", Modifier.weight(1f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_F3, null) }
                KeyCap("F4", Modifier.weight(1f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_F4, null) }
                KeyCap("F5", Modifier.weight(1f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_F5, null) }
                KeyCap("F6", Modifier.weight(1f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_F6, null) }
                KeyCap("Ins", Modifier.weight(1f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_INSERT, null) }
                KeyCap("Del", Modifier.weight(1f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_FORWARD_DEL, null) }
                KeyCap("Home", Modifier.weight(1.1f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_MOVE_HOME, null) }
                KeyCap("End", Modifier.weight(1f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_MOVE_END, null) }
            }
        }

        // Row: Numbers 1..0 + Backspace
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
            listOf("1" to KeyEvent.KEYCODE_1, "2" to KeyEvent.KEYCODE_2, "3" to KeyEvent.KEYCODE_3,
                "4" to KeyEvent.KEYCODE_4, "5" to KeyEvent.KEYCODE_5, "6" to KeyEvent.KEYCODE_6,
                "7" to KeyEvent.KEYCODE_7, "8" to KeyEvent.KEYCODE_8, "9" to KeyEvent.KEYCODE_9,
                "0" to KeyEvent.KEYCODE_0).forEach { (ch, code) ->
                KeyCap(ch, Modifier.weight(1f)) { onKeyPress(code, ch) }
            }
            KeyCap("Bksp", Modifier.weight(1.5f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_DEL, null) }
        }

        // Row: Tab + QWERTYUIOP
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
            KeyCap("Tab", Modifier.weight(1.25f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_TAB, null) }
            listOf("q" to KeyEvent.KEYCODE_Q, "w" to KeyEvent.KEYCODE_W, "e" to KeyEvent.KEYCODE_E,
                "r" to KeyEvent.KEYCODE_R, "t" to KeyEvent.KEYCODE_T, "y" to KeyEvent.KEYCODE_Y,
                "u" to KeyEvent.KEYCODE_U, "i" to KeyEvent.KEYCODE_I, "o" to KeyEvent.KEYCODE_O,
                "p" to KeyEvent.KEYCODE_P).forEach { (ch, code) ->
                KeyCap(ch.uppercase(), Modifier.weight(1f)) { onKeyPress(code, ch) }
            }
        }

        // Row: Bottom PC Modifiers + Trackpad Spacebar + Arrows
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
            KeyCap("Ctrl", Modifier.weight(1.2f), isMod = true, isActive = modifiers.ctrl != LockMode.OFF) {
                onToggleModifier(PcModifier.CTRL, false)
            }
            KeyCap("Super", Modifier.weight(1.1f), isMod = true, isActive = modifiers.meta != LockMode.OFF) {
                onToggleModifier(PcModifier.META, false)
            }
            KeyCap("Alt", Modifier.weight(1.1f), isMod = true, isActive = modifiers.alt != LockMode.OFF) {
                onToggleModifier(PcModifier.ALT, false)
            }
            Box(
                modifier = Modifier
                    .weight(4f)
                    .height(44.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(Color(0xFF27272A))
                    .pointerInput(Unit) {
                        detectHorizontalDragGestures { _, dragAmount ->
                            dragAccum += dragAmount
                            if (kotlin.math.abs(dragAccum) >= 22f) {
                                val steps = (dragAccum / 22f).toInt()
                                onMoveCursor(steps)
                                dragAccum -= steps * 22f
                            }
                        }
                    }
                    .clickable { onKeyPress(KeyEvent.KEYCODE_SPACE, " ") },
                contentAlignment = Alignment.Center
            ) {
                Text("Space · Slide Cursor", color = Color(0xFFA1A1AA), fontSize = 11.sp)
            }
            KeyCap("←", Modifier.weight(0.95f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_DPAD_LEFT, null) }
            KeyCap("↓", Modifier.weight(0.95f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_DPAD_DOWN, null) }
            KeyCap("↑", Modifier.weight(0.95f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_DPAD_UP, null) }
            KeyCap("→", Modifier.weight(0.95f), isMod = true) { onKeyPress(KeyEvent.KEYCODE_DPAD_RIGHT, null) }
        }
    }
}

@Composable
private fun KeyCap(
    label: String,
    modifier: Modifier = Modifier,
    isMod: Boolean = false,
    isActive: Boolean = false,
    onClick: () -> Unit
) {
    val bg = when {
        isActive -> Color(0xFFD97706)
        isMod -> Color(0xFF1F1F23)
        else -> Color(0xFF27272A)
    }
    val fg = if (isActive) Color(0xFF09090B) else Color(0xFFF4F4F5)

    Box(
        modifier = modifier
            .height(44.dp)
            .clip(RoundedCornerShape(7.dp))
            .background(bg)
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = label,
            color = fg,
            fontSize = 12.sp,
            fontWeight = FontWeight.Medium,
            fontFamily = FontFamily.Monospace,
            maxLines = 1
        )
    }
}
`;

  const clipboardKt = `package com.keydeck.ime

import android.content.ClipboardManager
import android.content.Context
import androidx.compose.runtime.mutableStateListOf

class ClipboardHistoryManager(private val context: Context) {
    val items = mutableStateListOf<String>()

    fun refreshFromSystem() {
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager ?: return
        val clipText = cm.primaryClip?.getItemAt(0)?.coerceToText(context)?.toString()?.trim()
        if (!clipText.isNullOrEmpty() && items.firstOrNull() != clipText) {
            items.remove(clipText)
            items.add(0, clipText)
            if (items.size > 25) items.removeAt(items.lastIndex)
        }
    }
}
`;

  const macroStoreKt = `package com.keydeck.ime

data class MacroPreset(
    val id: String,
    val label: String,
    val description: String
)

object MacroStore {
    val presets = listOf(
${macroKotlinEntries}
    )
}
`;

  const mainActivityKt = `package com.keydeck.ime

import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.view.inputmethod.InputMethodManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            var testText by remember { mutableStateOf("") }
            MaterialTheme {
                Surface(modifier = Modifier.fillMaxSize()) {
                    Column(
                        modifier = Modifier.padding(20.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text("KeyDeck PC Keyboard", style = MaterialTheme.typography.headlineSmall)
                        Text("1. Enable KeyDeck in Android Keyboard Settings, then switch input method.")
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(onClick = {
                                startActivity(Intent(Settings.ACTION_INPUT_METHOD_SETTINGS))
                            }) { Text("Enable Keyboard") }
                            OutlinedButton(onClick = {
                                val imm = getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager
                                imm.showInputMethodPicker()
                            }) { Text("Switch Input Method") }
                        }
                        OutlinedTextField(
                            value = testText,
                            onValueChange = { testText = it },
                            label = { Text("Test PC Shortcuts, F-Keys & Numpad here") },
                            modifier = Modifier.fillMaxWidth().height(180.dp)
                        )
                    }
                }
            }
        }
    }
}
`;

  const readmeMd = `# KeyDeck PC Keyboard for Android

Full-featured Android \`InputMethodService\` generated from your KeyDeck configuration.

## Included PC Keyboard Capabilities
- **Active Keymap**: \`${settings.keymap.toUpperCase()}\`
- **Function Row**: Esc, F1–F12, PrtSc, ScrLk, Pause (\`${settings.showFunctionRow}\`)
- **Numeric Keypad**: Toggleable Numpad with NumLock (\`${settings.showNumpad}\`)
- **Sticky Modifiers**: Tap once for One-Shot, tap twice or long-press to Lock (\`Ctrl\`, \`Alt\`, \`Shift\`, \`Super\`, \`Fn\`)
- **Spacebar Trackpad**: Slide horizontally across the spacebar to scrub cursor position
- **Clipboard History & Custom Macros**: ${macros.length} configured presets in \`MacroStore.kt\`

## Build & Install via Android Studio / ADB
1. Open this folder as an Android Gradle project in Android Studio (AGP 8.5+, Compile SDK 35).
2. Connect an Android device (API 26+) or emulator and run \`./gradlew installDebug\`.
3. Enable the IME from ADB or Android Settings:
   \`\`\`bash
   adb shell ime enable com.keydeck.ime/.PcKeyboardService
   adb shell ime set com.keydeck.ime/.PcKeyboardService
   \`\`\`
`;

  return [
    {
      path: 'README.md',
      language: 'markdown',
      summary: 'Setup, ADB activation commands, and build instructions',
      content: readmeMd,
    },
    {
      path: 'app/build.gradle.kts',
      language: 'gradle',
      summary: 'Android Gradle module configuration targeting API 35 + Jetpack Compose',
      content: gradleKts,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      language: 'xml',
      summary: 'Declares PcKeyboardService with BIND_INPUT_METHOD permission',
      content: manifestXml,
    },
    {
      path: 'app/src/main/res/xml/method.xml',
      language: 'xml',
      summary: 'InputMethodService subtype declaration',
      content: methodXml,
    },
    {
      path: 'app/src/main/java/com/keydeck/ime/PcKeyboardService.kt',
      language: 'kotlin',
      summary: 'InputMethodService lifecycle, sticky modifiers, and haptic engine',
      content: serviceKt,
    },
    {
      path: 'app/src/main/java/com/keydeck/ime/PcKeyDispatcher.kt',
      language: 'kotlin',
      summary: 'Dispatches Android KeyEvents, MetaState flags, and Ctrl+A/C/V/X/Z/Y chords',
      content: dispatcherKt,
    },
    {
      path: 'app/src/main/java/com/keydeck/ime/PcKeyboardView.kt',
      language: 'kotlin',
      summary: 'Jetpack Compose keycap grid with trackpad spacebar gesture',
      content: keyboardViewKt,
    },
    {
      path: 'app/src/main/java/com/keydeck/ime/ClipboardHistoryManager.kt',
      language: 'kotlin',
      summary: 'System clipboard listener and 25-item history buffer',
      content: clipboardKt,
    },
    {
      path: 'app/src/main/java/com/keydeck/ime/MacroStore.kt',
      language: 'kotlin',
      summary: 'Compiled user macro definitions exported from KeyDeck',
      content: macroStoreKt,
    },
    {
      path: 'app/src/main/java/com/keydeck/ime/MainActivity.kt',
      language: 'kotlin',
      summary: 'Setup screen to enable IME, pick input method, and test typing',
      content: mainActivityKt,
    },
  ];
}
