package com.audioplayer

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.uiautomator.By
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class SettingsInstrumentedTest : BaseInstrumentedTest() {

    @Test
    fun test01_settingsAppearanceAndToggles() {
        // Navigate to Settings tab
        navigateToTab("Settings")

        // Verify Settings headers
        assertTextVisible("Settings")
        assertTextVisible("APPEARANCE")
        assertTextVisible("PLAYBACK")
        assertTextVisible("ABOUT")

        // Test Light Mode toggle
        val lightModeBtn = waitFor(By.desc("Theme light"), 3000L) ?: waitFor(By.textContains("Light Mode"), 3000L)
        assertNotNull("Light Mode option should exist", lightModeBtn)
        lightModeBtn!!.click()
        sleep(1000)

        // Test Dark Mode toggle
        val darkModeBtn = waitFor(By.desc("Theme dark"), 3000L) ?: waitFor(By.textContains("Dark Mode"), 3000L)
        assertNotNull("Dark Mode option should exist", darkModeBtn)
        darkModeBtn!!.click()
        sleep(1000)

        // Test Follow System toggle
        val systemModeBtn = waitFor(By.desc("Theme system"), 3000L) ?: waitFor(By.textContains("Follow System"), 3000L)
        assertNotNull("Follow System option should exist", systemModeBtn)
        systemModeBtn!!.click()
        sleep(1000)
    }

    @Test
    fun test02_settingsPlaybackAndAbout() {
        navigateToTab("Settings")

        // Test Double-Tap Skip Time Cycling
        val skipTimeBtn = waitFor(By.desc("Double-Tap Skip Time"), 3000L) ?: waitFor(By.text("Double-Tap Skip Time"), 3000L)
        assertNotNull("Double-Tap Skip Time setting should exist", skipTimeBtn)

        // Click to cycle skip times
        skipTimeBtn!!.click()
        sleep(800)
        skipTimeBtn.click()
        sleep(800)

        // Verify engine and version rows
        assertTextVisible("Version")
        assertTextVisible("1.0.0")
        assertTextVisible("Engine")
        assertTextVisible("react-native-track-player")

        // Test About Dialog
        val aboutBtn = waitFor(By.text("About AudioPlayer"), 3000L)
        if (aboutBtn != null) {
            aboutBtn.click()
            sleep(1000)

            // Alert should pop up
            val okBtn = waitFor(By.text("OK"), 3000L)
            assertNotNull("OK button on About dialog should exist", okBtn)
            okBtn!!.click()
            sleep(1000)
        }
    }
}
