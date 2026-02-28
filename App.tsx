import "./global.css";
import { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { ScoreView } from "./components/ScoreView";
import { CustomKeypad } from "./components/CustomKeypad";
import { LyricsInput } from "./components/LyricsInput";
import { Library } from "./components/Library";
import { SingView } from "./components/SingView";
import { useSongStore } from "./store/songStore";

export default function App() {
  const { mode, loadSongs } = useSongStore();

  // Load songs on app start
  useEffect(() => {
    loadSongs();
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView className="flex-1 bg-paper" edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        {mode === 'lyrics' ? (
          <LyricsInput />
        ) : mode === 'library' ? (
          <Library />
        ) : mode === 'sing' ? (
          <SingView />
        ) : (
          <View className="flex-1">
            <ScoreView />
            <CustomKeypad />
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
