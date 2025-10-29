import React, { useEffect } from "react";
import { View, Text } from "react-native";
import { db } from "../config/firebase";
import { collection, getDocs } from "firebase/firestore";

export default function TestFirebase() {
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "users"));
        console.log("✅ Firestore connected! Số document:", querySnapshot.size);
      } catch (err) {
        console.error("❌ Firebase error:", err);
      }
    };

    fetchUsers();
  }, []);

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text>🔗 Kiểm tra kết nối Firebase...</Text>
    </View>
  );
}