package com.lj.endgame.ui.components

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.LruCache
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CloudDone
import androidx.compose.material.icons.filled.CloudOff
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.lj.endgame.data.api.EndgameApi
import com.lj.endgame.data.model.GameItem
import com.lj.endgame.data.prefs.AppPrefs
import com.lj.endgame.ui.theme.EndgameColors
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request

private object BitmapMemoryCache {
    private val cache = object : LruCache<String, Bitmap>(32) {}
    fun get(key: String): Bitmap? = cache.get(key)
    fun put(key: String, bmp: Bitmap) {
        cache.put(key, bmp)
    }
}

@Composable
fun NetworkImage(
    url: String?,
    contentDescription: String,
    httpClient: OkHttpClient,
    modifier: Modifier = Modifier,
    contentScale: ContentScale = ContentScale.Crop
) {
    var bitmap by remember(url) { mutableStateOf(url?.let { BitmapMemoryCache.get(it) }) }

    LaunchedEffect(url) {
        if (url.isNullOrBlank()) return@LaunchedEffect
        BitmapMemoryCache.get(url)?.let {
            bitmap = it
            return@LaunchedEffect
        }
        val fetched = withContext(Dispatchers.IO) {
            runCatching {
                val req = Request.Builder().url(url).build()
                httpClient.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) return@use null
                    val bytes = res.body?.bytes() ?: return@use null
                    BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                }
            }.getOrNull()
        }
        if (fetched != null) {
            BitmapMemoryCache.put(url, fetched)
            bitmap = fetched
        }
    }

    if (bitmap != null) {
        Image(
            bitmap = bitmap!!.asImageBitmap(),
            contentDescription = contentDescription,
            contentScale = contentScale,
            modifier = modifier
        )
    } else {
        Box(
            modifier = modifier.background(
                Brush.linearGradient(
                    listOf(Color(0xFF28104E), Color(0xFF53136B))
                )
            ),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = Icons.Default.SportsEsports,
                contentDescription = contentDescription,
                tint = EndgameColors.CyanAccent.copy(alpha = 0.75f),
                modifier = Modifier.size(36.dp)
            )
        }
    }
}

@Composable
fun RuntimeChip(gameType: String?, modifier: Modifier = Modifier) {
    val (label, tint) = when (gameType?.lowercase()) {
        "html5" -> "HTML5" to EndgameColors.CyanAccent
        "java" -> "JAVA WASM" to Color(0xFFFF9F43)
        "python" -> "PYTHON" to Color(0xFF4CD137)
        "3d" -> "3D WEBGL" to Color(0xFFE056FD)
        "external" -> "WEB" to EndgameColors.CyanAccent
        else -> "CLASSIC" to EndgameColors.ElectricPink
    }
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(6.dp),
        color = tint.copy(alpha = 0.16f),
        border = BorderStroke(1.dp, tint.copy(alpha = 0.5f))
    ) {
        Text(
            text = label,
            color = tint,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun GameCard(
    game: GameItem,
    prefs: AppPrefs,
    httpClient: OkHttpClient,
    onPlayClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier.fillMaxWidth(),
        onClick = onPlayClick,
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = EndgameColors.CardDark),
        border = BorderStroke(1.dp, EndgameColors.CardBorder)
    ) {
        Column {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(140.dp)
            ) {
                NetworkImage(
                    url = prefs.resolveAssetUrl(game.image_url),
                    contentDescription = game.title,
                    httpClient = httpClient,
                    modifier = Modifier
                        .fillMaxSize()
                        .clip(RoundedCornerShape(topStart = 16.dp, topEnd = 16.dp))
                )
                RuntimeChip(
                    gameType = game.game_type,
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .padding(10.dp)
                )
            }
            Column(modifier = Modifier.padding(14.dp)) {
                Text(
                    text = game.title,
                    color = EndgameColors.TextPrimary,
                    fontWeight = FontWeight.Bold,
                    fontSize = 17.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(modifier = Modifier.height(4.dp))
                val subtitle = buildString {
                    append(game.category_id?.name ?: "Arcade")
                    val dev = game.developer_id?.studio_name ?: game.developer_id?.name
                    if (!dev.isNullOrBlank()) append(" • $dev")
                }
                Text(
                    text = subtitle,
                    color = EndgameColors.CyanAccent,
                    fontSize = 12.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                if (!game.description.isNullOrBlank()) {
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = game.description,
                        color = EndgameColors.TextMuted,
                        fontSize = 13.sp,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                Spacer(modifier = Modifier.height(10.dp))
                Button(
                    onClick = onPlayClick,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = EndgameColors.ElectricPink)
                ) {
                    Icon(Icons.Default.SportsEsports, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("PLAY NOW", fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
fun ServerConfigDialog(
    prefs: AppPrefs,
    api: EndgameApi,
    onDismiss: () -> Unit,
    onSaved: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var apiInput by remember { mutableStateOf(prefs.getApiBaseUrl()) }
    var webInput by remember { mutableStateOf(prefs.getWebBaseUrl()) }
    var lanIpInput by remember { mutableStateOf("") }
    var testStatus by remember { mutableStateOf<String?>(null) }
    var testOk by remember { mutableStateOf<Boolean?>(null) }
    var testing by remember { mutableStateOf(false) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = EndgameColors.SurfaceDark,
        titleContentColor = EndgameColors.TextPrimary,
        textContentColor = EndgameColors.TextMuted,
        title = {
            Text("ENDGAME Server Connection", fontWeight = FontWeight.Bold)
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    "Use Live Cloud for instant 24/7 play, Emulator (10.0.2.2), or PC Wi-Fi IP.",
                    fontSize = 12.sp,
                    color = EndgameColors.TextMuted
                )

                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedButton(
                        onClick = {
                            apiInput = AppPrefs.LIVE_CLOUD_URL
                            webInput = AppPrefs.LIVE_CLOUD_URL
                        },
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("Live Cloud", fontSize = 11.sp)
                    }
                    OutlinedButton(
                        onClick = {
                            apiInput = AppPrefs.EMULATOR_API_URL
                            webInput = AppPrefs.EMULATOR_WEB_URL
                        },
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("Emulator", fontSize = 11.sp)
                    }
                    OutlinedButton(
                        onClick = {
                            val ip = lanIpInput.trim().ifEmpty { "10.118.138.219" }
                            lanIpInput = ip
                            apiInput = "http://$ip:5000"
                            webInput = "http://$ip:5173"
                        },
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("Wi-Fi LAN", fontSize = 11.sp)
                    }
                }

                OutlinedTextField(
                    value = lanIpInput,
                    onValueChange = {
                        lanIpInput = it
                        val clean = it.trim().removePrefix("http://").substringBefore(":")
                        if (clean.isNotEmpty()) {
                            apiInput = "http://$clean:5000"
                            webInput = "http://$clean:5173"
                        }
                    },
                    label = { Text("Quick PC Wi-Fi IP (e.g. 192.168.0.139)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                OutlinedTextField(
                    value = apiInput,
                    onValueChange = { apiInput = it },
                    label = { Text("Backend API URL (:5000)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                OutlinedTextField(
                    value = webInput,
                    onValueChange = { webInput = it },
                    label = { Text("Frontend Web URL (:5173)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    TextButton(
                        enabled = !testing,
                        onClick = {
                            prefs.setServerUrls(apiInput, webInput)
                            testing = true
                            testStatus = "Testing..."
                            testOk = null
                            scope.launch {
                                val res = api.checkHealth()
                                testing = false
                                res.onSuccess {
                                    testOk = true
                                    testStatus = "Connected: $it"
                                }.onFailure {
                                    testOk = false
                                    testStatus = it.message ?: "Failed"
                                }
                            }
                        }
                    ) {
                        Text("Test Connection", color = EndgameColors.CyanAccent)
                    }
                    if (testStatus != null) {
                        Icon(
                            imageVector = if (testOk == true) Icons.Default.CloudDone else Icons.Default.CloudOff,
                            contentDescription = null,
                            tint = if (testOk == true) EndgameColors.EmeraldOk else EndgameColors.CrimsonErr,
                            modifier = Modifier.size(16.dp)
                        )
                        Text(
                            text = testStatus!!,
                            fontSize = 11.sp,
                            color = if (testOk == true) EndgameColors.EmeraldOk else EndgameColors.CrimsonErr,
                            maxLines = 2
                        )
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    prefs.setServerUrls(apiInput, webInput)
                    onSaved()
                },
                colors = ButtonDefaults.buttonColors(containerColor = EndgameColors.ElectricPink)
            ) {
                Text("Save & Reload")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel", color = EndgameColors.TextMuted)
            }
        }
    )
}
