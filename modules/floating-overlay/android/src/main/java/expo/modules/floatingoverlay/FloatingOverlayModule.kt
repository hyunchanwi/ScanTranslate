package expo.modules.floatingoverlay

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.view.Gravity
import android.view.LayoutInflater
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.TextView
import android.widget.LinearLayout
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class FloatingOverlayModule : Module() {
  private var windowManager: WindowManager? = null
  private var floatingView: View? = null
  private var textView: TextView? = null

  override fun definition() = ModuleDefinition {
    Name("FloatingOverlay")

    Function("checkPermission") {
      val context = appContext.reactContext ?: return@Function false
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        return@Function Settings.canDrawOverlays(context)
      }
      return@Function true
    }

    Function("requestPermission") {
      val context = appContext.reactContext ?: return@Function null
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        if (!Settings.canDrawOverlays(context)) {
          val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:" + context.packageName)
          )
          intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          context.startActivity(intent)
        }
      }
      return@Function null
    }

    Function("showOverlay") {
      val context = appContext.reactContext ?: return@Function false

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(context)) {
        return@Function false
      }

      if (floatingView != null) {
        return@Function true // Already showing
      }

      windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager

      // Create a simple LinearLayout programmatically
      val layout = LinearLayout(context).apply {
        orientation = LinearLayout.VERTICAL
        setBackgroundColor(Color.parseColor("#99000000")) // Semi-transparent black
        setPadding(32, 24, 32, 24)
        
        // Add rounded corners via a custom drawable if needed, or keep it simple
      }

      textView = TextView(context).apply {
        text = "번역 대기 중..."
        setTextColor(Color.WHITE)
        textSize = 18f
        gravity = Gravity.CENTER
        setShadowLayer(4f, 2f, 2f, Color.BLACK)
      }

      layout.addView(textView)
      floatingView = layout

      val layoutFlag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      } else {
        @Suppress("DEPRECATION")
        WindowManager.LayoutParams.TYPE_PHONE
      }

      val params = WindowManager.LayoutParams(
        WindowManager.LayoutParams.WRAP_CONTENT,
        WindowManager.LayoutParams.WRAP_CONTENT,
        layoutFlag,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
        PixelFormat.TRANSLUCENT
      )

      // Start position at bottom center
      params.gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
      params.y = 200

      // Add simple dragging capability
      var initialX = 0
      var initialY = 0
      var initialTouchX = 0f
      var initialTouchY = 0f

      floatingView?.setOnTouchListener { v, event ->
        when (event.action) {
          MotionEvent.ACTION_DOWN -> {
            initialX = params.x
            initialY = params.y
            initialTouchX = event.rawX
            initialTouchY = event.rawY
            true
          }
          MotionEvent.ACTION_MOVE -> {
            params.x = initialX + (event.rawX - initialTouchX).toInt()
            params.y = initialY - (event.rawY - initialTouchY).toInt() // Y is inverted for BOTTOM gravity
            windowManager?.updateViewLayout(floatingView, params)
            true
          }
          else -> false
        }
      }

      try {
        windowManager?.addView(floatingView, params)
      } catch (e: Exception) {
        e.printStackTrace()
        return@Function false
      }

      return@Function true
    }

    Function("hideOverlay") {
      if (floatingView != null && windowManager != null) {
        try {
          windowManager?.removeView(floatingView)
        } catch (e: Exception) {
          e.printStackTrace()
        }
        floatingView = null
        textView = null
      }
      return@Function null
    }

    Function("updateText") { text: String ->
      if (textView != null) {
        // Must run on main UI thread
        appContext.currentActivity?.runOnUiThread {
          textView?.text = text
        }
      }
      return@Function null
    }
  }
}
