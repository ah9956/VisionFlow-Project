import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Linking, // Used to open other apps or web browsers
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
} from "react-native";

// Your Google Cloud API Key. 
const YOUTUBE_API_KEY = "YourAPIKey";

const YouTubeRecommendationsScreen = ({ route }) => {
  // Grab the search term passed from the TaskDetail screen.
  const youtubeSearch = route?.params?.youtubeSearch || "";
  
  // State to track if we are currently waiting for the internet
  const [loading, setLoading] = useState(true);
  
  // State to hold the actual video data once it arrives
  const [videos, setVideos] = useState([]);

  // This runs automatically exactly once when the screen opens
  useEffect(() => {
    const fetchVideos = async () => {
      // If there is no search term, don't bother asking YouTube.
      if (!youtubeSearch) {
        setVideos([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        // We build the specific URL to ask Google for the data.
        // encodeURIComponent ensures spaces in the search term are converted to safe characters (like %20).
        const endpoint = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=5&q=${encodeURIComponent(
          youtubeSearch
        )}&key=${YOUTUBE_API_KEY}`;

        // Make the network request
        const res = await fetch(endpoint);
        const data = await res.json();

        // If Google gets mad at us (e.g., quota exceeded), throw an error
        if (!res.ok) {
          throw new Error(data?.error?.message || "Failed to fetch YouTube videos.");
        }

        // Save the array of videos to our state
        setVideos(data?.items || []);
      } catch (err) {
        console.log("YouTube fetch error:", err);
        Alert.alert("Error", "Could not load YouTube recommendations.");
      } finally {
        // Whether it succeeded or failed, turn off the loading spinner
        setLoading(false);
      }
    };

    fetchVideos();
  }, [youtubeSearch]);

  // --- SMART VIDEO OPENER ---
  const openVideo = async (videoId) => {
    // A special URL format that tells the phone "Open this in the YouTube app"
    const appUrl = `vnd.youtube://${videoId}`;
    // The standard URL format for web browsers
    const webUrl = `https://www.youtube.com/watch?v=${videoId}`;

    try {
      // Step 1: Ask the phone if the YouTube app is installed
      const canOpenApp = await Linking.canOpenURL(appUrl);
      
      if (canOpenApp) {
        // It is! Open the native app.
        await Linking.openURL(appUrl);
        return;
      }

      // Step 2: If the app isn't installed, fall back to opening the phone's web browser.
      await Linking.openURL(webUrl);
    } catch (e) {
      console.log("Open video error:", e);
      Alert.alert("Error", "Could not open this video.");
    }
  };

  // --- HOW WE DRAW A SINGLE VIDEO CARD ---
  const renderItem = ({ item }) => {
    // Digging through Google's messy JSON structure to find what we need
    const videoId = item?.id?.videoId;
    const title = item?.snippet?.title || "Untitled Video";
    
    // Try to get a medium quality thumbnail, fallback to default if missing
    const thumbnail =
      item?.snippet?.thumbnails?.medium?.url ||
      item?.snippet?.thumbnails?.default?.url;

    // Safety check
    if (!videoId) return null;

    return (
      <TouchableOpacity style={styles.card} onPress={() => openVideo(videoId)}>
        {thumbnail ? <Image source={{ uri: thumbnail }} style={styles.thumbnail} /> : null}
        <View style={styles.cardContent}>
          {/* numberOfLines={2} prevents extremely long titles from ruining the layout */}
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  // --- WHAT ACTUALLY RENDERS ON SCREEN ---
  
  // If we are waiting for the internet, draw a completely different UI (the spinner)
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#FFD700" />
        <Text style={styles.loadingText}>Fetching top tutorials...</Text>
      </View>
    );
  }

  // Once data is here, draw the list
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Top 5 Video Tutorials</Text>
      <Text style={styles.subHeading} numberOfLines={2}>
        Query: {youtubeSearch || "N/A"}
      </Text>

      <FlatList
        data={videos}
        // Tells React how to uniquely identify each item in the list
        keyExtractor={(item, index) => item?.id?.videoId || `${index}`}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 24 }}
        
        // If the search returned 0 results, show this text automatically
        ListEmptyComponent={
          <Text style={styles.emptyText}>No videos found for this query.</Text>
        }
      />
    </View>
  );
};

// ... Visual styles
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212", padding: 16 },
  center: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: { color: "#a1a1aa", marginTop: 12, fontSize: 14 },
  heading: { color: "#fff", fontSize: 22, fontWeight: "800", marginBottom: 6 },
  subHeading: { color: "#a1a1aa", fontSize: 13, marginBottom: 16 },

  card: {
    backgroundColor: "#1E1E1E",
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#27272a",
    marginBottom: 14,
  },
  thumbnail: {
    width: "100%",
    height: 190, // Fixed height for consistency
    backgroundColor: "#27272a",
  },
  cardContent: {
    padding: 12,
  },
  title: {
    color: "#f4f4f5",
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 22,
  },
  emptyText: {
    color: "#a1a1aa",
    textAlign: "center",
    marginTop: 24,
  },
});

export default YouTubeRecommendationsScreen;