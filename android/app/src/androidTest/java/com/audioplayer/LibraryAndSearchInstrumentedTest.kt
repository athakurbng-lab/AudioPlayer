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
class LibraryAndSearchInstrumentedTest : BaseInstrumentedTest() {

    @Test
    fun test01_libraryScreenDisplaysSongs() {
        navigateToTab("Library")
        // Verify Library screen search bar and tracks
        assertExists(By.desc("Library Search"), 10000L)
        assertTextContainsVisible("songs", 10000L)

        // Check that scanned audio tracks are rendered
        val hasTrack = waitFor(By.textContains("TestSong"), 10000L) != null ||
                       waitFor(By.textContains("Over_the_Horizon"), 10000L) != null
        assertTrue("At least one audio track should be listed in the library", hasTrack)
    }

    @Test
    fun test02_librarySearchFilter() {
        // Locate search input
        val searchInput = waitFor(By.desc("Library Search")) 
            ?: waitFor(By.text("Search songs, artists…"))
        assertNotNull("Search input should be present in Library", searchInput)

        // Type query 'Alpha'
        searchInput!!.text = "Alpha"
        sleep(1000)

        // TestSongAlpha should be visible
        assertTextContainsVisible("Alpha")

        // Clear query to restore full library list via clear button
        val clearBtn = waitFor(By.desc("Clear Search"), 3000L) ?: waitFor(By.text("✕"), 3000L)
        if (clearBtn != null) {
            clearBtn.click()
        } else {
            searchInput.text = ""
        }
        sleep(1000)
        
        // Blur input by tapping title header to close keyboard
        val header = device.findObject(By.text("Library"))
        header?.click()
        sleep(500)

        // Verify tracks reappear
        val restored = waitFor(By.textContains("TestSong"), 5000L)
            ?: waitFor(By.textContains("Over_the_Horizon"), 5000L)
        assertNotNull("Tracks should be restored after search is cleared", restored)
    }

    @Test
    fun test03_songRenamingModal() {
        navigateToTab("Library")

        // Wait for any library scanning to complete
        device.wait(Until.gone(By.text("Scanning audio files…")), 15000L)

        // Find a song to test renaming
        val songItem = waitFor(By.textContains("TestSong"), 15000L)
            ?: waitFor(By.descContains("TestSong"), 15000L)
            ?: waitFor(By.textContains("Over_the_Horizon"), 15000L)
            ?: waitFor(By.descContains("Over_the_Horizon"), 15000L)
        assertNotNull("Song item should exist to test renaming", songItem)

        // Long click to trigger Rename Song modal
        val rect = songItem!!.visibleBounds
        device.swipe(rect.centerX(), rect.centerY(), rect.centerX(), rect.centerY(), 100)
        sleep(1500)

        // Verify Rename Song modal is visible
        val renameTitle = waitFor(By.text("Rename Song"), 5000L)
        assertNotNull("Rename Song modal should appear upon long press", renameTitle)

        val renameInput = waitFor(By.desc("Rename Song Input"))
            ?: waitFor(By.clazz("android.widget.EditText"))
        assertNotNull("Rename input must be present", renameInput)

        // Dismiss modal via Cancel to preserve song list state
        val cancelBtn = waitFor(By.desc("Cancel Rename Button"), 3000L)
            ?: waitFor(By.text("Cancel"), 3000L)
        assertNotNull("Cancel button should exist in rename modal", cancelBtn)
        cancelBtn!!.click()
        val modalGone = device.wait(Until.gone(By.text("Rename Song")), 5000L)
        assertTrue("Rename modal must be dismissed", modalGone)
        sleep(1000)

        // Verify we are back on Library screen
        assertExists(By.desc("Library Search"))
    }

    @Test
    fun test04_searchTabFuzzySearchAndPlay() {
        // Wait for any library scanning to complete
        device.wait(Until.gone(By.text("Scanning audio files…")), 15000L)

        // Navigate to Search tab using robust helper
        navigateToTab("Search")

        // Verify Search screen input is visible
        val searchInput = waitFor(By.desc("Search Query Input"), 5000L)
            ?: waitFor(By.text("Search any song, artist, album…"), 5000L)
        assertNotNull("Search input on Search screen should be present", searchInput)

        // Type search query
        searchInput!!.text = "Alpha"
        hideKeyboard()
        sleep(1500)

        // Verify search result item appears (exclude EditText by filtering for TextView or desc)
        val resultItem = waitFor(By.clazz("android.widget.TextView").textContains("Alpha"), 5000L)
            ?: waitFor(By.descContains("Alpha"), 5000L)
        assertNotNull("Fuzzy search should find track matching query", resultItem)

        // Tap result to start playback
        resultItem!!.click()
        sleep(2000)

        // MiniPlayer should now be visible at the bottom
        val miniPlayer = waitFor(By.desc("Mini Player"), 10000L)
            ?: waitFor(By.desc("Mini Play Pause"), 5000L)
            ?: waitFor(By.textContains("⏸"), 5000L)
        assertTrue("MiniPlayer should appear upon playing a song from Search", miniPlayer != null)

        // Return to Library tab to leave a clean state
        navigateToTab("Library")
    }
}
