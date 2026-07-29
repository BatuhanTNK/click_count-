package com.maesto.clickandcount

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.os.Build
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject

class CounterWidget : AppWidgetProvider() {

    companion object {
        const val ACTION_INCREMENT = "com.maesto.clickandcount.ACTION_WIDGET_INCREMENT"
        const val ACTION_DECREMENT = "com.maesto.clickandcount.ACTION_WIDGET_DECREMENT"
        
        fun updateAppWidget(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int) {
            val views = RemoteViews(context.packageName, R.layout.counter_widget_layout)
            
            val prefs = context.getSharedPreferences("WidgetPrefs", Context.MODE_PRIVATE)
            val jsonString = prefs.getString("counters_data", null)
            val theme = prefs.getString("widget_theme", "dark") ?: "dark"
            val size = prefs.getString("widget_size", "medium") ?: "medium"
            
            if (jsonString != null && jsonString.isNotEmpty()) {
                try {
                    val jsonArray = JSONArray(jsonString)
                    if (jsonArray.length() > 0) {
                        val counter = jsonArray.getJSONObject(0)
                        val id = counter.optString("id", "")
                        val name = counter.optString("name", "Sayaç")
                        val value = counter.optInt("value", 0)
                        val colorStr = counter.optString("color", "#FFFFFF")
                        val targetGoal = counter.optInt("targetGoal", 0)
                        val streak = counter.optInt("streak", 0)

                        views.setTextViewText(R.id.widget_title, name)
                        views.setTextViewText(R.id.widget_value, value.toString())

                        // Apply Theme settings
                        when (theme) {
                            "light" -> {
                                views.setInt(R.id.widget_container, "setBackgroundColor", Color.parseColor("#FFFFFF"))
                                views.setTextColor(R.id.widget_title, Color.parseColor("#1A1A1A"))
                                views.setTextColor(R.id.widget_info, Color.parseColor("#666666"))
                                try {
                                    views.setTextColor(R.id.widget_value, Color.parseColor(colorStr))
                                } catch (e: Exception) {
                                    views.setTextColor(R.id.widget_value, Color.parseColor("#4A90D9"))
                                }
                                views.setTextColor(R.id.btn_increment, Color.parseColor("#1A1A1A"))
                                views.setTextColor(R.id.btn_decrement, Color.parseColor("#1A1A1A"))
                            }
                            "gradient" -> {
                                // Background matches the counter theme color itself
                                try {
                                    views.setInt(R.id.widget_container, "setBackgroundColor", Color.parseColor(colorStr))
                                } catch (e: Exception) {
                                    views.setInt(R.id.widget_container, "setBackgroundColor", Color.parseColor("#4A90D9"))
                                }
                                views.setTextColor(R.id.widget_title, Color.parseColor("#FFFFFF"))
                                views.setTextColor(R.id.widget_info, Color.parseColor("#E0E0E0"))
                                views.setTextColor(R.id.widget_value, Color.parseColor("#FFFFFF"))
                                views.setTextColor(R.id.btn_increment, Color.parseColor("#FFFFFF"))
                                views.setTextColor(R.id.btn_decrement, Color.parseColor("#FFFFFF"))
                            }
                            else -> { // "dark"
                                views.setInt(R.id.widget_container, "setBackgroundColor", Color.parseColor("#1E1E1E"))
                                views.setTextColor(R.id.widget_title, Color.parseColor("#FFFFFF"))
                                views.setTextColor(R.id.widget_info, Color.parseColor("#A0A0A0"))
                                try {
                                    views.setTextColor(R.id.widget_value, Color.parseColor(colorStr))
                                } catch (e: Exception) {
                                    views.setTextColor(R.id.widget_value, Color.WHITE)
                                }
                                views.setTextColor(R.id.btn_increment, Color.parseColor("#FFFFFF"))
                                views.setTextColor(R.id.btn_decrement, Color.parseColor("#FFFFFF"))
                            }
                        }

                        // Apply Size settings
                        if (size == "small") {
                            views.setViewVisibility(R.id.btn_decrement, android.view.View.GONE)
                            views.setViewVisibility(R.id.widget_info, android.view.View.GONE)
                        } else {
                            views.setViewVisibility(R.id.btn_decrement, android.view.View.VISIBLE)
                            views.setViewVisibility(R.id.widget_info, android.view.View.VISIBLE)
                        }

                        val infoText = if (targetGoal > 0) {
                            "Hedef: $targetGoal | Seri: $streak"
                        } else {
                            "Seri: $streak"
                        }
                        views.setTextViewText(R.id.widget_info, infoText)
                        
                        // Increment PendingIntent
                        val incrementIntent = Intent(context, CounterWidget::class.java).apply {
                            action = ACTION_INCREMENT
                            putExtra("counter_id", id)
                        }
                        val incrementPendingIntent = PendingIntent.getBroadcast(
                            context,
                            1,
                            incrementIntent,
                            PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_MUTABLE else 0)
                        )
                        views.setOnClickPendingIntent(R.id.btn_increment, incrementPendingIntent)

                        // Decrement PendingIntent
                        val decrementIntent = Intent(context, CounterWidget::class.java).apply {
                            action = ACTION_DECREMENT
                            putExtra("counter_id", id)
                        }
                        val decrementPendingIntent = PendingIntent.getBroadcast(
                            context,
                            2,
                            decrementIntent,
                            PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_MUTABLE else 0)
                        )
                        views.setOnClickPendingIntent(R.id.btn_decrement, decrementPendingIntent)
                    } else {
                        showEmptyState(views, theme)
                    }
                } catch (e: Exception) {
                    showEmptyState(views, theme)
                }
            } else {
                showEmptyState(views, theme)
            }

            // Click container to open application
            val openAppIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
            if (openAppIntent != null) {
                val openAppPendingIntent = PendingIntent.getActivity(
                    context,
                    0,
                    openAppIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0)
                )
                views.setOnClickPendingIntent(R.id.widget_container, openAppPendingIntent)
            }

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }

        private fun showEmptyState(views: RemoteViews, theme: String) {
            views.setTextViewText(R.id.widget_title, "Sayaç Yok")
            views.setTextViewText(R.id.widget_value, "0")
            views.setTextViewText(R.id.widget_info, "Uygulamaya girin")

            when (theme) {
                "light" -> {
                    views.setInt(R.id.widget_container, "setBackgroundColor", Color.parseColor("#FFFFFF"))
                    views.setTextColor(R.id.widget_title, Color.parseColor("#1A1A1A"))
                    views.setTextColor(R.id.widget_value, Color.parseColor("#4A90D9"))
                    views.setTextColor(R.id.widget_info, Color.parseColor("#666666"))
                }
                "gradient" -> {
                    views.setInt(R.id.widget_container, "setBackgroundColor", Color.parseColor("#4A90D9"))
                    views.setTextColor(R.id.widget_title, Color.parseColor("#FFFFFF"))
                    views.setTextColor(R.id.widget_value, Color.parseColor("#FFFFFF"))
                    views.setTextColor(R.id.widget_info, Color.parseColor("#E0E0E0"))
                }
                else -> { // "dark"
                    views.setInt(R.id.widget_container, "setBackgroundColor", Color.parseColor("#1E1E1E"))
                    views.setTextColor(R.id.widget_title, Color.parseColor("#FFFFFF"))
                    views.setTextColor(R.id.widget_value, Color.parseColor("#4A90D9"))
                    views.setTextColor(R.id.widget_info, Color.parseColor("#A0A0A0"))
                }
            }
        }
    }

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (appWidgetId in appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        val action = intent.action
        if (action == ACTION_INCREMENT || action == ACTION_DECREMENT) {
            val counterId = intent.getStringExtra("counter_id")
            if (counterId != null) {
                val prefs = context.getSharedPreferences("WidgetPrefs", Context.MODE_PRIVATE)
                val jsonString = prefs.getString("counters_data", null)
                if (jsonString != null && jsonString.isNotEmpty()) {
                    try {
                        val jsonArray = JSONArray(jsonString)
                        for (i in 0 until jsonArray.length()) {
                            val counter = jsonArray.getJSONObject(i)
                            if (counter.optString("id") == counterId) {
                                val value = counter.optInt("value", 0)
                                val step = counter.optInt("step", 1)
                                val targetGoal = counter.optInt("targetGoal", 0)
                                var streak = counter.optInt("streak", 0)
                                var lastCompletedAt = counter.optLong("lastCompletedAt", 0)
                                
                                val newValue = if (action == ACTION_INCREMENT) {
                                    val tempValue = value + step
                                    
                                    // Streak/Goal logic check
                                    if (targetGoal > 0 && tempValue >= targetGoal) {
                                        val todayStart = System.currentTimeMillis() - (System.currentTimeMillis() % (24 * 60 * 60 * 1000))
                                        if (lastCompletedAt < todayStart) {
                                            streak += 1
                                            lastCompletedAt = System.currentTimeMillis()
                                        }
                                    }
                                    tempValue
                                } else {
                                    maxOf(0, value - step)
                                }
                                
                                counter.put("value", newValue)
                                counter.put("updatedAt", System.currentTimeMillis())
                                counter.put("streak", streak)
                                counter.put("lastCompletedAt", lastCompletedAt)
                                break
                            }
                        }
                        
                        prefs.edit().putString("counters_data", jsonArray.toString()).apply()
                        
                        // Force update all widgets
                        val appWidgetManager = AppWidgetManager.getInstance(context)
                        val thisWidget = ComponentName(context, CounterWidget::class.java)
                        val appWidgetIds = appWidgetManager.getAppWidgetIds(thisWidget)
                        for (appWidgetId in appWidgetIds) {
                            updateAppWidget(context, appWidgetManager, appWidgetId)
                        }
                    } catch (e: Exception) {
                        e.printStackTrace()
                    }
                }
            }
        }
    }
}
