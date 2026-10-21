package com.audioplayer

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.uiautomator.By
import androidx.test.uiautomator.Until
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.FixMethodOrder
import org.junit.Test
import org.junit.runner.RunWith
import org.junit.runners.MethodSorters

@RunWith(AndroidJUnit4::class)
@FixMethodOrder(MethodSorters.NAME_ASCENDING)
class PlaybackAndPlayerInstrumentedTest : BaseInstrumentedTest() {

    private fun ensurePlayerScreenOpen() {
        val existingClose = device.findObject(By.desc("Close Player"))
        if (existingClose != null) return

        // Wait for any audio file scanning to complete
        device.wait(Until.gone(By.text("Scanning audio files…")), 15000L)

        var mini = device.findObject(By.desc("Mini Player"))
        if (mini == null) {
            navigateToTab("Library")
            val song = waitFor(By.textContains("TestSong"), 15000L)
                ?: waitFor(By.descContains("TestSong"), 15000L)
                ?: waitFor(By.textContains("Over_the_Horizon"), 15000L)
                ?: waitFor(By.descContains("Over_the_Horizon"), 15000L)
            assertNotNull("Must find a song to start playback", song)
            song!!.click()
            sleep(2000)
            mini = waitFor(By.desc("Mini Player"), 8000L)
        }
        assertNotNull("Mini Player should be present", mini)
        val rect = mini!!.visibleBounds
        device.click(rect.left + 150, rect.centerY())
        val opened = waitFor(By.desc("Close Player"), 10000L)
        assertNotNull("PlayerScreen should open after clicking Mini Player", opened)
        sleep(1000)
    }

    @Test
    fun test01_miniPlayerControlsAndNavigation() {
        // Tap on a song from the library
        val songItem = waitFor(By.textContains("TestSong"), 5000L)
            ?: waitFor(By.textContains("Over_the_Horizon"), 5000L)
        assertNotNull("Must find a song item in library to play", songItem)
        songItem!!.click()
        sleep(2000)

        // Verify MiniPlayer appears
        val miniPlayer = waitFor(By.desc("Mini Player"), 5000L)
        assertNotNull("MiniPlayer must be displayed when song starts", miniPlayer)

        // Toggle pause/play on MiniPlayer
        val miniPlayPause = waitFor(By.desc("Mini Play Pause"), 3000L)
        if (miniPlayPause != null) {
            miniPlayPause.click()
            sleep(1000)
            miniPlayPause.click()
            sleep(1000)
        }

        // Tap MiniPlayer body to navigate to PlayerScreen
        miniPlayer?.click()
        sleep(2000)

        // Verify PlayerScreen is displayed
        assertExists(By.desc("Close Player"))
        assertTextVisible("Now Playing")
    }

    @Test
    fun test02_playerScreenTransportAndModes() {
        // Open player screen via robust helper
        ensurePlayerScreenOpen()

        val closeBtn = waitFor(By.desc("Close Player"), 5000L)
        assertNotNull("Close Player button should be present on PlayerScreen", closeBtn)

        // Test Play/Pause button
        val playPauseBtn = waitFor(By.desc("Play Pause"), 5000L)
        assertNotNull("Play/Pause button should exist", playPauseBtn)
        playPauseBtn!!.click()
        sleep(1000)
        playPauseBtn.click()
        sleep(1000)

        // Test Next button
        val nextBtn = waitFor(By.desc("Next Track"), 5000L)
        assertNotNull("Next track button should exist", nextBtn)
        nextBtn!!.click()
        sleep(2000)

        // Test Previous button
        val prevBtn = waitFor(By.desc("Previous Track"), 5000L)
        assertNotNull("Previous track button should exist", prevBtn)
        prevBtn!!.click()
        sleep(2000)

        // Test Playback Mode cycling: Off -> All -> One -> Shuffle -> Off
        val cycleBtn = waitFor(By.desc("Cycle Playback Mode"), 5000L)
        assertNotNull("Cycle playback mode button should exist", cycleBtn)

        // Cycle 1: Off -> All (icon: 🔁)
        cycleBtn!!.click()
        sleep(800)
        assertTrue("Mode should advance to All (🔁)", waitFor(By.textContains("🔁"), 3000L) != null)

        // Cycle 2: All -> One (icon: 🔂)
        cycleBtn.click()
        sleep(800)
        assertTrue("Mode should advance to One (🔂)", waitFor(By.textContains("🔂"), 3000L) != null)

        // Cycle 3: One -> Shuffle (icon: 🔀)
        cycleBtn.click()
        sleep(800)
        assertTrue("Mode should advance to Shuffle (🔀)", waitFor(By.textContains("🔀"), 3000L) != null)

        // Cycle 4: Shuffle -> Off (icon: ➡️)
        cycleBtn.click()
        sleep(800)
        assertTrue("Mode should cycle back to Off (➡️)", waitFor(By.textContains("➡️"), 3000L) != null)
    }

    @Test
    fun test03_playerSpeedPicker() {
        ensurePlayerScreenOpen()

        // Tap speed picker button
        val speedBtn = waitFor(By.desc("Playback Speed"), 5000L)
        assertNotNull("Speed picker button should exist", speedBtn)
        speedBtn!!.click()
        sleep(1000)

        // Verify speed picker modal
        assertTextVisible("Playback Speed")

        // Select 1.5×
        val opt15 = waitFor(By.text("1.5×"), 3000L)
        assertNotNull("1.5× option should be listed", opt15)
        opt15!!.click()
        sleep(1000)

        // Verify speed button now reflects 1.5×
        assertTextVisible("1.5×")

        // Reset speed to 1×
        waitFor(By.desc("Playback Speed"), 3000L)?.click()
        sleep(1000)
        waitFor(By.text("1×"), 3000L)?.click()
        sleep(1000)
        assertTextVisible("1×")
    }

    @Test
    fun test04_bookmarksAndSleepTimer() {
        ensurePlayerScreenOpen()

        // 1. Add Bookmark
        val addBookmarkBtn = waitFor(By.desc("Add Bookmark"), 5000L)
        assertNotNull("Add Bookmark button should exist", addBookmarkBtn)
        addBookmarkBtn!!.click()
        sleep(1000)

        // Input bookmark name
        val bmInput = waitFor(By.desc("Bookmark Name Input"), 3000L)
            ?: waitFor(By.clazz("android.widget.EditText"), 3000L)
        assertNotNull("Bookmark name input should be present", bmInput)
        bmInput!!.text = "Test Bookmark 1"
        hideKeyboard()
        sleep(500)

        // Tap Save
        val saveBmBtn = waitFor(By.desc("Save Bookmark Button"), 3000L) ?: waitFor(By.text("Save"), 3000L)
        assertNotNull("Save bookmark button should be present", saveBmBtn)
        saveBmBtn!!.click()
        hideKeyboard()
        sleep(1500)

        // View Bookmarks list
        val viewBookmarksBtn = waitFor(By.desc("View Bookmarks"), 3000L) ?: waitFor(By.text("🔖"), 3000L)
        assertNotNull("View bookmarks button should be present in header", viewBookmarksBtn)
        viewBookmarksBtn!!.click()
        sleep(1000)

        // Verify "Test Bookmark 1" is listed
        assertTextVisible("Test Bookmark 1")

        // Delete bookmark
        val deleteBtn = waitFor(By.desc("Delete Bookmark"), 3000L) ?: waitFor(By.text("✕"), 3000L)
        deleteBtn?.click()
        sleep(1000)

        // Close bookmarks modal
        val closeBmModal = waitFor(By.desc("Close Bookmarks"), 3000L) ?: waitFor(By.text("Close"), 3000L)
        assertNotNull("Close bookmarks button should exist", closeBmModal)
        closeBmModal!!.click()
        device.wait(Until.gone(By.text("Bookmarks")), 5000L)
        sleep(1000)

        // 2. Sleep Timer
        val sleepBtn = waitFor(By.desc("Sleep Timer"), 5000L)
        assertNotNull("Sleep timer button should exist", sleepBtn)
        sleepBtn!!.click()
        sleep(1000)

        // Verify Sleep Timer modal
        assertTextVisible("Sleep Timer")
        val sleepInput = waitFor(By.desc("Sleep Minutes Input"), 3000L)
            ?: waitFor(By.clazz("android.widget.EditText"), 3000L)
        sleepInput?.text = "20"
        hideKeyboard()
        sleep(500)

        val startSleepBtn = waitFor(By.desc("Start Sleep Timer"), 3000L) ?: waitFor(By.text("Start"), 3000L)
        startSleepBtn?.click()
        hideKeyboard()
        sleep(1500)

        // Verify countdown text is visible (starts with ⏰)
        val hasCountdown = waitFor(By.textContains("⏰"), 3000L) != null
        assertTrue("Countdown display should be active on Sleep Timer button", hasCountdown)

        // Tap to turn off sleep timer
        val activeSleepBtn = waitFor(By.textContains("⏰"), 3000L)
        activeSleepBtn?.click()
        sleep(1000)

        // 3. Return to Main Screen via back button
        val backBtn = waitFor(By.desc("Close Player"), 3000L)
        backBtn?.click()
        sleep(1500)
        assertTextVisible("Library")
    }
}
