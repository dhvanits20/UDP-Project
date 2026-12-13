package com.lj.endgame.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

object EndgameColors {
    val DeepBg = Color(0xFF0D051B)
    val SurfaceDark = Color(0xFF170B2C)
    val CardDark = Color(0xFF21113D)
    val CardBorder = Color(0xFF3E226E)
    val NeonMagenta = Color(0xFFB01BA5)
    val ElectricPink = Color(0xFFFF2E93)
    val CyanAccent = Color(0xFF00E5FF)
    val GoldCoin = Color(0xFFFFD166)
    val EmeraldOk = Color(0xFF2EE59D)
    val CrimsonErr = Color(0xFFFF4D6D)
    val TextPrimary = Color(0xFFF6F2FF)
    val TextMuted = Color(0xFFA799C7)
}

private val EndgameDarkScheme = darkColorScheme(
    primary = EndgameColors.ElectricPink,
    onPrimary = Color.White,
    secondary = EndgameColors.CyanAccent,
    onSecondary = EndgameColors.DeepBg,
    tertiary = EndgameColors.NeonMagenta,
    background = EndgameColors.DeepBg,
    onBackground = EndgameColors.TextPrimary,
    surface = EndgameColors.SurfaceDark,
    onSurface = EndgameColors.TextPrimary,
    surfaceVariant = EndgameColors.CardDark,
    onSurfaceVariant = EndgameColors.TextMuted,
    error = EndgameColors.CrimsonErr,
    outline = EndgameColors.CardBorder
)

@Composable
fun EndgameTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = EndgameDarkScheme,
        content = content
    )
}
