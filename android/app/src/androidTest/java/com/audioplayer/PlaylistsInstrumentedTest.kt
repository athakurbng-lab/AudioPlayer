package com.audioplayer

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.uiautomator.By
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.FixMethodOrder
import org.junit.Test
import org.junit.runner.RunWith
import org.junit.runners.MethodSorters

@RunWith(AndroidJUnit4::class)
@FixMethodOrder(MethodSorters.NAME_ASCENDING)
class PlaylistsInstrumentedTest : BaseInstrumentedTest() {

    @Test
    fun test01_playlistsTabAndSmartPlaylists() {
        // Navigate to Playlists tab
        navigateToTab("Playlists")

        // Verify Playlists screen
        assertTextVisible("Playlists")
        assertTextContainsVisible("Most Played")
        assertTextContainsVisible("Recently Played")

        // Open Most Played smart playlist
        findAndClick(By.descContains("Most Played"))
        sleep(1500)

        // Verify smart playlist detail opened
        assertTextContainsVisible("Most Played")

        // Back to Playlists tab
        val backBtn = waitFor(By.desc("Back to Playlists"), 3000L) ?: waitFor(By.text("‹ Back"), 3000L)
        backBtn?.click()
        sleep(1500)
        assertTextVisible("Playlists")
    }

    @Test
    fun test02_createAndManagePlaylistLifecycle() {
        navigateToTab("Playlists")

        val playlistName = "AutoTest_${System.currentTimeMillis() % 100000}"

        // 1. Create Playlist via FAB
        val newPlaylistBtn = waitFor(By.desc("New Playlist"), 5000L) ?: waitFor(By.text("+"), 5000L)
        assertNotNull("New Playlist (+) button must exist", newPlaylistBtn)
        newPlaylistBtn!!.click()
        sleep(1000)

        // Verify modal
        assertTextVisible("New Playlist")
        val nameInput = waitFor(By.desc("Playlist Name Input"), 3000L)
            ?: waitFor(By.clazz("android.widget.EditText"), 3000L)
        assertNotNull("Playlist name input should be present", nameInput)
        nameInput!!.text = playlistName
        hideKeyboard()
        sleep(500)

        val createBtn = waitFor(By.desc("Save Playlist Button"), 3000L)
            ?: waitFor(By.text("Create"), 3000L)
        createBtn?.click()
        hideKeyboard()
        sleep(1500)

        // Verify playlist is in the list
        assertTextVisible(playlistName)

        // 2. Open Playlist Detail
        val playlistItem = waitFor(By.text(playlistName), 5000L)
        assertNotNull("Newly created playlist should be clickable", playlistItem)
        playlistItem!!.click()
        sleep(1500)

        assertTextVisible(playlistName)

        // 3. Add Song to Playlist
        val addSongBtn = waitFor(By.desc("Add Song to Playlist"), 5000L) ?: waitFor(By.text("+ Song"), 5000L)
        assertNotNull("+ Song button must be present", addSongBtn)
        addSongBtn!!.click()
        sleep(1500)

        // Select first available song in modal
        val songInModal = waitFor(By.textContains("TestSong"), 5000L)
            ?: waitFor(By.textContains("Over_the_Horizon"), 5000L)
        assertNotNull("Should find a song in Add Song modal", songInModal)
        val addedSongName = songInModal!!.text
        songInModal.click()
        sleep(1500)

        // Verify song is added to playlist
        assertTextContainsVisible(addedSongName)

        // 4. Test duplicate prevention
        val addSongAgainBtn = waitFor(By.desc("Add Song to Playlist"), 5000L) ?: waitFor(By.text("+ Song"), 5000L)
        assertNotNull("+ Song button must be present for duplicate test", addSongAgainBtn)
        addSongAgainBtn!!.click()
        sleep(1500)
        val duplicateSong = waitFor(By.text(addedSongName), 5000L)
        duplicateSong?.click()
        sleep(1500)

        // Duplicate alert should appear
        val alertTitle = waitFor(By.text("Already in playlist"), 3000L)
        if (alertTitle != null) {
            val okBtn = waitFor(By.text("OK"), 3000L)
            okBtn?.click()
            sleep(1000)
        }

        // Close add song modal if still open
        val doneBtn = waitFor(By.text("Done"), 2000L)
        doneBtn?.click()
        sleep(500)

        // 5. Create Sub-folder inside playlist
        val addFolderBtn = waitFor(By.desc("Add Folder"), 3000L) ?: waitFor(By.text("+ Folder"), 3000L)
        if (addFolderBtn != null) {
            addFolderBtn.click()
            sleep(1000)
            val folderInput = waitFor(By.desc("Folder Name Input"), 3000L) ?: waitFor(By.clazz("android.widget.EditText"), 3000L)
            folderInput?.text = "SubFolder Alpha"
            hideKeyboard()
            val saveFolderBtn = waitFor(By.desc("Save Folder Button"), 3000L) ?: waitFor(By.text("Create"), 3000L)
            saveFolderBtn?.click()
            hideKeyboard()
            sleep(1500)
            assertTextContainsVisible("SubFolder Alpha")
        }

        // 6. Test Sort Modal
        val sortBar = waitFor(By.textContains("Sort:"), 3000L)
        if (sortBar != null) {
            sortBar.click()
            sleep(1000)
            assertTextVisible("Sort By")
            val optName = waitFor(By.textContains("Name"), 3000L)
            optName?.click()
            sleep(1000)
        }

        // 7. Navigate back to Playlists tab
        val backToPlaylists = waitFor(By.desc("Back to Playlists"), 3000L) ?: waitFor(By.text("‹ Back"), 3000L)
        backToPlaylists?.click()
        sleep(1500)

        // 8. Delete Playlist via long press
        val targetPlaylist = waitFor(By.text(playlistName), 5000L)
        if (targetPlaylist != null) {
            try {
                targetPlaylist.longClick()
            } catch (_: Exception) {
                val bounds = targetPlaylist.visibleBounds
                device.swipe(bounds.centerX(), bounds.centerY(), bounds.centerX(), bounds.centerY(), 150)
            }
            sleep(1500)

            val deleteAlertBtn = waitFor(By.text("Delete"), 3000L) ?: waitFor(By.text("DELETE"), 3000L)
            deleteAlertBtn?.click()
            sleep(1500)
        }
    }
}
