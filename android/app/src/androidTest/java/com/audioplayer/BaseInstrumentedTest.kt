package com.audioplayer

import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.BySelector
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.UiObject2
import androidx.test.uiautomator.Until
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Before

open class BaseInstrumentedTest {
    protected lateinit var device: UiDevice
    protected val timeout = 35000L

    companion object {
        private var permissionsGranted = false
    }

    @Before
    open fun setUp() {
        device = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
        
        // Ensure device is awake and unlocked
        device.executeShellCommand("svc power stayon true")
        device.executeShellCommand("cmd statusbar collapse")
        device.executeShellCommand("wm dismiss-keyguard")
        device.executeShellCommand("input keyevent 82")

        val pkg = "com.audioplayer"
        // Pre-grant runtime permissions only once per test run
        if (!permissionsGranted) {
            device.executeShellCommand("pm grant $pkg android.permission.READ_MEDIA_AUDIO")
            device.executeShellCommand("pm grant $pkg android.permission.READ_MEDIA_IMAGES")
            device.executeShellCommand("pm grant $pkg android.permission.READ_MEDIA_VIDEO")
            device.executeShellCommand("pm grant $pkg android.permission.READ_EXTERNAL_STORAGE")
            device.executeShellCommand("pm grant $pkg android.permission.WRITE_EXTERNAL_STORAGE")
            permissionsGranted = true
            sleep(1000)
        }

        // Always bring MainActivity to foreground
        device.executeShellCommand("am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n $pkg/.MainActivity")
        waitForAppUiReady()
    }

    protected fun waitForAppUiReady() {
        // Wait for React Native UI to mount and render
        val ready = device.wait(Until.hasObject(By.descContains("Tab-")), timeout) ||
                    device.wait(Until.hasObject(By.desc("Close Player")), 10000L)
        assertTrue("AudioPlayer main UI should be ready", ready)
        // Wait for media scanner banner to finish if scanning
        device.wait(Until.gone(By.text("Scanning audio files…")), 20000L)
        sleep(500)
    }

    protected fun hideKeyboard() {
        // No-op: Accessibility actions set text directly without requiring back key presses
    }

    protected fun navigateToTab(tabName: String) {
        // If PlayerScreen is open, close it first to return to main tabs
        val closeBtn = device.findObject(By.desc("Close Player"))
        if (closeBtn != null) {
            closeBtn.click()
            sleep(1000)
        }

        // Ensure UI has rendered root tabs
        device.wait(Until.hasObject(By.descContains("Tab-")), timeout)

        val tabObj = waitFor(By.desc("Tab-$tabName"), timeout)
            ?: waitFor(By.descContains("Tab-$tabName"), timeout)
            ?: waitFor(By.descContains(tabName), timeout)
        assertNotNull("Bottom tab '$tabName' must be found", tabObj)
        if (!tabObj!!.isSelected) {
            tabObj.click()
            sleep(1000)
        }
    }

    protected fun waitFor(selector: BySelector, customTimeout: Long = timeout): UiObject2? {
        device.wait(Until.hasObject(selector), customTimeout)
        return device.findObject(selector)
    }

    protected fun findAndClick(selector: BySelector, customTimeout: Long = timeout) {
        val obj = waitFor(selector, customTimeout)
        assertNotNull("Target object for click not found: $selector", obj)
        obj!!.click()
    }

    protected fun assertExists(selector: BySelector, customTimeout: Long = timeout) {
        val found = device.wait(Until.hasObject(selector), customTimeout)
        assertTrue("Element should exist: $selector", found)
    }

    protected fun assertTextVisible(text: String, customTimeout: Long = timeout) {
        val found = device.wait(Until.hasObject(By.text(text)), customTimeout)
        assertTrue("Text '$text' should be visible on screen", found)
    }

    protected fun assertTextContainsVisible(text: String, customTimeout: Long = timeout) {
        val found = device.wait(Until.hasObject(By.textContains(text)), customTimeout)
        assertTrue("Text containing '$text' should be visible on screen", found)
    }

    protected fun enterText(selector: BySelector, text: String, customTimeout: Long = timeout) {
        val input = waitFor(selector, customTimeout)
        assertNotNull("Input field not found: $selector", input)
        input!!.text = text
        hideKeyboard()
    }

    protected fun sleep(ms: Long) {
        Thread.sleep(ms)
    }
}
