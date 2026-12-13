package com.lj.endgame

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.webkit.*
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import com.lj.endgame.data.prefs.AppPrefs
import com.lj.endgame.ui.theme.EndgameColors
import com.lj.endgame.ui.theme.EndgameTheme

class MainActivity : ComponentActivity() {
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private lateinit var fileChooserLauncher: ActivityResultLauncher<Intent>

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val prefs = AppPrefs(applicationContext)

        fileChooserLauncher = registerForActivityResult(
            ActivityResultContracts.StartActivityForResult()
        ) { result ->
            val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
            filePathCallback?.onReceiveValue(uris)
            filePathCallback = null
        }

        setContent {
            EndgameTheme {
                EndgameSingleWebShell(
                    prefs = prefs,
                    onOpenFileChooser = { callback, intent ->
                        filePathCallback?.onReceiveValue(null)
                        filePathCallback = callback
                        runCatching { fileChooserLauncher.launch(intent) }
                            .onFailure {
                                filePathCallback?.onReceiveValue(null)
                                filePathCallback = null
                            }
                    },
                    onOpenExternalUrl = { uri ->
                        runCatching {
                            startActivity(Intent(Intent.ACTION_VIEW, uri))
                        }
                    }
                )
            }
        }
    }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun EndgameSingleWebShell(
    prefs: AppPrefs,
    onOpenFileChooser: (ValueCallback<Array<Uri>>, Intent) -> Unit,
    onOpenExternalUrl: (Uri) -> Unit
) {
    var webViewRef by remember { mutableStateOf<WebView?>(null) }
    var canGoBack by remember { mutableStateOf(false) }
    var initialLoaded by remember { mutableStateOf(false) }
    var pageError by remember { mutableStateOf<String?>(null) }
    var showServerDialog by remember { mutableStateOf(false) }
    var activeUrl by remember { mutableStateOf(prefs.getWebBaseUrl()) }
    var customFullscreenView by remember { mutableStateOf<View?>(null) }
    var customViewCallback by remember { mutableStateOf<WebChromeClient.CustomViewCallback?>(null) }

    BackHandler(enabled = customFullscreenView != null || canGoBack) {
        if (customFullscreenView != null) {
            customViewCallback?.onCustomViewHidden()
            customFullscreenView = null
            customViewCallback = null
        } else if (webViewRef?.canGoBack() == true) {
            webViewRef?.goBack()
        }
    }

    if (showServerDialog) {
        var customUrlInput by remember { mutableStateOf(activeUrl) }
        AlertDialog(
            onDismissRequest = { showServerDialog = false },
            containerColor = EndgameColors.SurfaceDark,
            title = { Text("Server Endpoint", color = EndgameColors.TextPrimary, fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        OutlinedButton(
                            onClick = { customUrlInput = AppPrefs.LIVE_CLOUD_URL },
                            modifier = Modifier.weight(1f)
                        ) { Text("Live Cloud", fontSize = 11.sp) }
                        OutlinedButton(
                            onClick = { customUrlInput = AppPrefs.EMULATOR_WEB_URL },
                            modifier = Modifier.weight(1f)
                        ) { Text("Emulator", fontSize = 11.sp) }
                    }
                    OutlinedTextField(
                        value = customUrlInput,
                        onValueChange = { customUrlInput = it },
                        label = { Text("ENDGAME URL") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        prefs.setServerUrls(customUrlInput, customUrlInput)
                        activeUrl = prefs.getWebBaseUrl()
                        pageError = null
                        showServerDialog = false
                        webViewRef?.loadUrl(activeUrl)
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = EndgameColors.ElectricPink)
                ) { Text("Connect") }
            },
            dismissButton = {
                TextButton(onClick = { showServerDialog = false }) { Text("Cancel") }
            }
        )
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(EndgameColors.DeepBg)
            .windowInsetsPadding(WindowInsets.systemBars)
    ) {
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { ctx ->
                WebView(ctx).apply {
                    layoutParams = ViewGroup.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                    )
                    setBackgroundColor(android.graphics.Color.parseColor("#0D051B"))

                    val webView = this
                    CookieManager.getInstance().apply {
                        setAcceptCookie(true)
                        setAcceptThirdPartyCookies(webView, true)
                    }

                    settings.apply {
                        javaScriptEnabled = true
                        domStorageEnabled = true
                        databaseEnabled = true
                        allowFileAccess = true
                        mediaPlaybackRequiresUserGesture = false
                        loadWithOverviewMode = true
                        useWideViewPort = true
                        builtInZoomControls = false
                        displayZoomControls = false
                        cacheMode = WebSettings.LOAD_DEFAULT
                        mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
                    }

                    webChromeClient = object : WebChromeClient() {
                        override fun onProgressChanged(view: WebView?, newProgress: Int) {
                            if (newProgress >= 80 && !initialLoaded) {
                                initialLoaded = true
                            }
                        }

                        override fun onShowFileChooser(
                            webView: WebView?,
                            filePathCallback: ValueCallback<Array<Uri>>?,
                            fileChooserParams: FileChooserParams?
                        ): Boolean {
                            if (filePathCallback == null) return false
                            val intent = fileChooserParams?.createIntent()
                                ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                                    addCategory(Intent.CATEGORY_OPENABLE)
                                    type = "*/*"
                                }
                            onOpenFileChooser(filePathCallback, intent)
                            return true
                        }

                        override fun onShowCustomView(view: View?, callback: CustomViewCallback?) {
                            customFullscreenView = view
                            customViewCallback = callback
                        }

                        override fun onHideCustomView() {
                            customFullscreenView = null
                            customViewCallback = null
                        }
                    }

                    webViewClient = object : WebViewClient() {
                        override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                            val uri = request?.url ?: return false
                            val scheme = uri.scheme?.lowercase() ?: ""
                            if (scheme == "mailto" || scheme == "tel") {
                                onOpenExternalUrl(uri)
                                return true
                            }
                            val host = uri.host?.lowercase() ?: ""
                            val allowed = host.contains("up.railway.app") ||
                                host == "10.0.2.2" ||
                                host == "localhost" ||
                                host.startsWith("192.168.") ||
                                host.startsWith("10.")
                            if (!allowed && (scheme == "http" || scheme == "https")) {
                                onOpenExternalUrl(uri)
                                return true
                            }
                            return false
                        }

                        override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                            pageError = null
                        }

                        override fun onPageFinished(view: WebView?, url: String?) {
                            initialLoaded = true
                            canGoBack = view?.canGoBack() == true
                            CookieManager.getInstance().flush()
                        }

                        override fun onReceivedError(
                            view: WebView?,
                            request: WebResourceRequest?,
                            error: WebResourceError?
                        ) {
                            if (request?.isForMainFrame == true) {
                                initialLoaded = true
                                pageError = error?.description?.toString()
                                    ?: "Unable to connect to ENDGAME server."
                            }
                        }
                    }

                    loadUrl(activeUrl)
                    webViewRef = this
                }
            }
        )

        // Custom Fullscreen Video / Game Overlay
        customFullscreenView?.let { fsView ->
            AndroidView(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color.Black),
                factory = { ctx ->
                    FrameLayout(ctx).apply {
                        (fsView.parent as? ViewGroup)?.removeView(fsView)
                        addView(
                            fsView,
                            ViewGroup.LayoutParams(
                                ViewGroup.LayoutParams.MATCH_PARENT,
                                ViewGroup.LayoutParams.MATCH_PARENT
                            )
                        )
                    }
                }
            )
        }

        // Splash Loader while first screen paints
        if (!initialLoaded) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(EndgameColors.DeepBg),
                contentAlignment = Alignment.Center
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Row {
                        Text("END", color = EndgameColors.ElectricPink, fontWeight = FontWeight.Black, fontSize = 34.sp)
                        Text("GAME", color = Color.White, fontWeight = FontWeight.Black, fontSize = 34.sp)
                    }
                    Spacer(modifier = Modifier.height(16.dp))
                    CircularProgressIndicator(color = EndgameColors.ElectricPink)
                }
            }
        }

        // Clean Offline / Error Overlay
        pageError?.let { err ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(EndgameColors.DeepBg)
                    .padding(24.dp),
                contentAlignment = Alignment.Center
            ) {
                Card(
                    colors = CardDefaults.cardColors(containerColor = EndgameColors.CardDark),
                    border = BorderStroke(1.dp, EndgameColors.NeonMagenta),
                    shape = RoundedCornerShape(16.dp)
                ) {
                    Column(
                        modifier = Modifier.padding(22.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text("Connection Lost", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp)
                        Text(err, color = EndgameColors.TextMuted, fontSize = 13.sp)
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            Button(
                                onClick = {
                                    pageError = null
                                    webViewRef?.loadUrl(activeUrl)
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = EndgameColors.ElectricPink)
                            ) { Text("Retry") }
                            OutlinedButton(onClick = { showServerDialog = true }) {
                                Text("Server URL", color = EndgameColors.CyanAccent)
                            }
                        }
                    }
                }
            }
        }
    }
}
