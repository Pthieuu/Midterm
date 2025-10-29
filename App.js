import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  Image,
  TouchableOpacity,
  Alert,
  StyleSheet,
  SafeAreaView,
  ScrollView, 
} from "react-native";
import { auth, db } from "./src/config/firebaseConfig";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { collection, addDoc, getDocs, deleteDoc, doc, updateDoc } from "firebase/firestore";
import * as ImagePicker from "expo-image-picker";

export default function App() {
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);

  // States cho Add User
  const [username, setUsername] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [imageBase64, setImageBase64] = useState(null);
  const [showAddScreen, setShowAddScreen] = useState(false); 

  // STATES MỚI cho Edit User
  const [showEditScreen, setShowEditScreen] = useState(false);
  const [editingUser, setEditingUser] = useState(null); 
  const [editUsername, setEditUsername] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [editImageBase64, setEditImageBase64] = useState(null);

  const [searchKey, setSearchKey] = useState("");
  const [users, setUsers] = useState([]);
  const usersCollection = collection(db, "users");

  const handleLogin = async () => {
    try {
      await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
      setLoggedIn(true);
    } catch (err) {
      Alert.alert("Login failed", err.message);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setLoggedIn(false);
  };

  const fetchUsers = async () => {
    const querySnapshot = await getDocs(usersCollection);
    const data = querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    setUsers(data);
  };

  useEffect(() => {
    if (loggedIn) fetchUsers();
  }, [loggedIn]);

  // Hàm chung để chọn ảnh (dùng cho cả Add và Edit)
  const pickImage = async (isEdit = false) => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission denied");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.7,
        base64: true,
      });
      if (!result.canceled) {
         if (isEdit) {
            setEditImageBase64(result.assets[0].base64);
         } else {
            setImageBase64(result.assets[0].base64);
         }
      }
    } catch (err) {
      Alert.alert("Error", "Cannot pick image: " + err.message);
    }
  };

  // Hàm Add User (giữ nguyên logic)
  const handleAddUser = async () => {
    if (!username || !userEmail || !userPassword) {
      Alert.alert("Lỗi", "Vui lòng điền đủ Username, Email và Password.");
      return;
    }
    try {
      await addDoc(usersCollection, {
        username,
        email: userEmail,
        password: userPassword,
        image: imageBase64 ? `data:image/jpeg;base64,${imageBase64}` : null,
      });
      setUsername("");
      setUserEmail("");
      setUserPassword("");
      setImageBase64(null);
      fetchUsers();
      setShowAddScreen(false);
      Alert.alert("Thành công", "Đã thêm người dùng mới!");
    } catch (err) {
      Alert.alert("Error", err.message);
    }
  };

  // HÀM MỚI: Bắt đầu chỉnh sửa
  const startEditUser = (user) => {
    setEditingUser(user);
    setEditUsername(user.username);
    setEditPassword(""); 
    // Lấy base64 từ data URI nếu có
    const base64Part = user.image ? user.image.split(',')[1] : null;
    setEditImageBase64(base64Part);
    setShowEditScreen(true);
  };

  // HÀM MỚI: Cập nhật nhiều trường
  const handleEditUser = async () => {
    if (!editingUser) return;

    try {
      const updateData = {
        username: editUsername,
      };

      // Cập nhật ảnh (chuyển base64 ngược lại thành data URI)
      updateData.image = editImageBase64 ? `data:image/jpeg;base64,${editImageBase64}` : null;
      
      // Cập nhật mật khẩu (chỉ khi có thay đổi)
      if (editPassword) {
        updateData.password = editPassword; 
      }

      await updateDoc(doc(db, "users", editingUser.id), updateData);

      setShowEditScreen(false);
      setEditingUser(null);
      fetchUsers();
      Alert.alert("Thành công", "Đã cập nhật thông tin người dùng!");
    } catch (err) {
      Alert.alert("Lỗi", err.message);
    }
  };


  const handleDeleteUser = async (id) => {
    await deleteDoc(doc(db, "users", id));
    fetchUsers();
  };

  // BỎ QUA handleUpdateUser CŨ (dùng Alert.prompt)

  const filteredUsers = users.filter(
    (item) =>
      item.username.toLowerCase().includes(searchKey.toLowerCase()) ||
      item.email.toLowerCase().includes(searchKey.toLowerCase())
  );

  const UserCard = ({ item }) => (
    <View style={styles.card}>
      {item.image ? (
        <Image source={{ uri: item.image }} style={styles.cardImage} />
      ) : (
        <View style={styles.cardImagePlaceholder} />
      )}
      <Text style={styles.cardName}>{item.username}</Text>
      <Text style={styles.cardId}>ID: {item.id.slice(0, 8)}...</Text>
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => startEditUser(item)} // Gọi hàm startEditUser mới
        >
          <Text style={styles.editBtnText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() => handleDeleteUser(item.id)}
        >
          <Text style={styles.deleteBtnText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // MÀN HÌNH "ADD USER" MỚI (giống mẫu)
  const renderAddUserScreen = () => (
    <SafeAreaView style={styles.fullScreenContainer}>
      <View style={styles.addUserHeader}>
        <TouchableOpacity
          onPress={() => {
            setShowAddScreen(false);
            setImageBase64(null);
            setUsername("");
            setUserEmail("");
            setUserPassword("");
          }}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>{"< Users"}</Text> 
        </TouchableOpacity>
        <Text style={styles.addUserHeaderTitle}>Add User</Text>
      </View>

      <ScrollView contentContainerStyle={{paddingBottom: 40}}>
        <View style={styles.addUserContent}>
          <View style={styles.imageSection}>
            <Image
              source={
                imageBase64
                  ? { uri: `data:image/jpeg;base64,${imageBase64}` }
                  : { uri: "https://via.placeholder.com/150/f0f0f0?text=User+Avatar" }
              }
              style={styles.userImage}
            />
            <TouchableOpacity style={styles.cameraButton} onPress={() => pickImage(false)}>
              <Text style={styles.cameraButtonText}>📸</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.inputLabel}>👤 Username</Text>
          <TextInput
            style={styles.productInput}
            value={username}
            onChangeText={setUsername}
            placeholder="Enter username"
          />

          <Text style={styles.inputLabel}>📧 Email</Text>
          <TextInput
            style={styles.productInput}
            value={userEmail}
            onChangeText={setUserEmail}
            placeholder="Enter email"
            keyboardType="email-address"
          />
          
          <Text style={styles.inputLabel}>🔒 Password</Text>
          <TextInput
            style={styles.productInput}
            value={userPassword}
            onChangeText={setUserPassword}
            placeholder="Enter password"
            secureTextEntry
          />

          <TouchableOpacity style={styles.addUserBtn} onPress={handleAddUser}>
            <Text style={styles.addUserBtnText}>➕ Add User</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowAddScreen(false)}>
            <Text style={styles.cancelBtnText}>❌ Cancel</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );

  // MÀN HÌNH "EDIT USER" MỚI
  const renderEditUserScreen = () => (
    <SafeAreaView style={styles.fullScreenContainer}>
      <View style={styles.addUserHeader}>
        <TouchableOpacity
          onPress={() => setShowEditScreen(false)}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>{"< Users"}</Text>
        </TouchableOpacity>
        <Text style={styles.addUserHeaderTitle}>Edit User</Text>
      </View>

      <ScrollView contentContainerStyle={{paddingBottom: 40}}>
        <View style={styles.addUserContent}>
          {/* Khu vực hình ảnh */}
          <View style={styles.imageSection}>
            <Image
              source={
                editImageBase64
                  ? { uri: `data:image/jpeg;base64,${editImageBase64}` }
                  : { uri: "https://via.placeholder.com/150/f0f0f0?text=User+Avatar" }
              }
              style={styles.userImage}
            />
            <TouchableOpacity style={styles.cameraButton} onPress={() => pickImage(true)}>
              <Text style={styles.cameraButtonText}>📸</Text>
            </TouchableOpacity>
          </View>

          {/* Trường nhập liệu Username */}
          <Text style={styles.inputLabel}>👤 Username</Text>
          <TextInput
            style={styles.productInput}
            value={editUsername}
            onChangeText={setEditUsername}
            placeholder="Enter new username"
          />

          {/* Trường nhập liệu Email (Chỉ hiển thị, không cho sửa email) */}
          <Text style={styles.inputLabel}>📧 Email</Text>
          <TextInput
            style={[styles.productInput, {backgroundColor: '#eee'}]}
            value={editingUser?.email || ''}
            editable={false}
          />


          {/* Trường nhập liệu Password */}
          <Text style={styles.inputLabel}>🔒 Password</Text>
          <TextInput
            style={styles.productInput}
            value={editPassword}
            onChangeText={setEditPassword}
            placeholder="Enter new password (leave blank to keep current)"
            secureTextEntry
          />

          {/* Nút SAVE (màu Xanh) */}
          <TouchableOpacity style={styles.addUserBtn} onPress={handleEditUser}>
            <Text style={styles.addUserBtnText}>💾 Save Changes</Text>
          </TouchableOpacity>

          {/* Nút Cancel (màu Đỏ) */}
          <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowEditScreen(false)}>
            <Text style={styles.cancelBtnText}>❌ Cancel</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );


  // --- LOGIC HIỂN THỊ CHÍNH ---
  if (!loggedIn) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loginContainer}>
          <Image source={{uri: "https://reactnative.dev/img/tiny_logo.png"}} style={styles.logo}/>
          <Text style={styles.loginTitle}>Admin Login</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputIcon}>📧</Text>
            <TextInput
              placeholder="Email"
              value={loginEmail}
              onChangeText={setLoginEmail}
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputIcon}>🔒</Text>
            <TextInput
              placeholder="Password"
              value={loginPassword}
              secureTextEntry
              onChangeText={setLoginPassword}
              style={styles.input}
            />
          </View>

          <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
            <Text style={styles.loginButtonText}>Login</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Ưu tiên hiển thị màn hình Edit User
  if (showEditScreen) {
      return renderEditUserScreen();
  }
  
  // Sau đó là màn hình Add User
  if (showAddScreen) {
    return renderAddUserScreen();
  }


  // MÀN HÌNH DANH SÁCH USER CŨ
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.headerBar}>
        <Text style={styles.headerTitle}>Admin Panel (Users)</Text>
        <TouchableOpacity style={styles.headerAddBtn} onPress={handleLogout}>
          <Text style={styles.headerAddBtnText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name/email..."
          placeholderTextColor="#999"
          value={searchKey}
          onChangeText={setSearchKey}
        />
        <TouchableOpacity style={styles.addBtn} onPress={fetchUsers}>
          <Text style={styles.addBtnText}>↻</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <UserCard item={item} />}
        numColumns={2}
        contentContainerStyle={{ paddingBottom: 100, paddingHorizontal: 4 }}
        columnWrapperStyle={{ justifyContent: "space-between" }}
        ListEmptyComponent={
          <Text style={{ textAlign: "center", marginTop: 30, color: "#aaa" }}>
            No Data
          </Text>
        }
      />

      <TouchableOpacity
        style={styles.floatingAddBtn}
        onPress={() => setShowAddScreen(true)}
      >
        <Text style={styles.floatingAddBtnText}>+</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

// --- STYLES MỚI VÀ CŨ ---

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f1f3f7" },

  // --- Login Styles (Giữ nguyên) ---
  loginContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  inputGroup: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f3f5f7",
    borderRadius: 16,
    marginBottom: 18,
    paddingHorizontal: 20,
    paddingVertical: 8,
    width: "100%",
    maxWidth: 360,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  inputIcon: {
    fontSize: 32,
    marginRight: 12,
    alignSelf: "center",
  },
  input: {
    flex: 1,
    backgroundColor: "transparent",
    paddingVertical: 10,
    fontSize: 18,
    color: "#222",
    marginLeft: 2,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 20,
    marginBottom: 24,
    alignSelf: "center",
  },
  loginTitle: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 20,
    color: "#206943",
  },
  loginButton: {
    backgroundColor: "#206943",
    padding: 13,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 18,
    width: 140,
    alignSelf: "center",
    shadowColor: "#206943",
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
  loginButtonText: { color: "#fff", fontWeight: "700", fontSize: 18 },


  // --- Header & Search Styles (Giữ nguyên) ---
  headerBar: {
    flexDirection: "row",
    padding: 16,
    backgroundColor: "#206943",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: { color: "#fff", fontSize: 21, fontWeight: "700" },
  headerAddBtn: {
    backgroundColor: "#e84c4c",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  headerAddBtnText: { color: "#fff", fontSize: 15, fontWeight: "600" },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    padding: 10,
    paddingHorizontal: 14,
  },
  searchInput: {
    backgroundColor: "#fff",
    flex: 1,
    borderRadius: 20,
    fontSize: 15,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#ececec",
  },
  addBtn: {
    backgroundColor: "#206943",
    marginLeft: 10,
    padding: 10,
    borderRadius: 20,
    alignItems: "center",
  },
  addBtnText: { color: "#fff", fontSize: 18, fontWeight: "bold" },

  // --- Floating Button Style (Giữ nguyên) ---
  floatingAddBtn: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#206943",
    justifyContent: "center",
    alignItems: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  floatingAddBtnText: {
    color: "#fff",
    fontSize: 36,
    fontWeight: "700",
    lineHeight: 36,
  },

  // --- Card Styles (Chỉnh sửa nhẹ) ---
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 13,
    marginBottom: 16,
    width: "48%",
    shadowColor: "#000",
    shadowOpacity: 0.07,
    shadowRadius: 7,
    elevation: 2,
  },
  cardImage: { 
    width: "100%",
    height: 90,
    borderRadius: 13,
    resizeMode: "cover",
    backgroundColor: "#f5f5f7",
    marginBottom: 4,
  },
  cardImagePlaceholder: {
    width: "100%",
    height: 90,
    borderRadius: 13,
    backgroundColor: "#eee",
    marginBottom: 4,
  },
  cardName: { fontWeight: "600", fontSize: 15, marginBottom: 2 },
  cardId: { color: "#a0a0a0", fontSize: 11, marginBottom: 6 },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  editBtn: {
    backgroundColor: "#206943",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: "center",
    flex: 1,
    marginRight: 8,
  },
  editBtnText: { color: "#fff", fontWeight: "bold", fontSize: 12 },
  deleteBtn: {
    backgroundColor: "#e84c4c",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: "center",
    flex: 1,
  },
  deleteBtnText: { color: "#fff", fontWeight: "bold", fontSize: 12 },


  // --- STYLES MỚI CHO MÀN HÌNH ADD/EDIT USER ---
  fullScreenContainer: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  addUserHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    height: 60,
    position: 'relative',
  },
  addUserHeaderTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  backButton: {
    position: 'absolute',
    left: 16,
    paddingVertical: 4,
    paddingRight: 15,
  },
  backButtonText: {
    color: '#007AFF',
    fontSize: 16,
  },
  addUserContent: {
    padding: 20,
    paddingTop: 0,
  },
  imageSection: {
    alignItems: "center",
    marginVertical: 20,
  },
  userImage: { // Hình tròn cho Avatar
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    resizeMode: 'cover',
  },
  cameraButton: {
    position: "absolute",
    bottom: 0,
    right: 100,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: '#ddd',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  cameraButtonText: {
    fontSize: 24, 
    lineHeight: 28,
  },
  inputLabel: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
    marginBottom: 4,
    marginTop: 15,
  },
  productInput: { // Style input hiện đại hơn (dùng chung cho cả Add và Edit)
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginBottom: 5,
  },
  addUserBtn: {
    backgroundColor: "#206943",
    padding: 15,
    borderRadius: 8,
    marginTop: 25,
    alignItems: "center",
    flexDirection: 'row',
    justifyContent: 'center',
  },
  addUserBtnText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 17,
  },
  cancelBtn: {
    backgroundColor: "#d9534f",
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
    alignItems: "center",
    flexDirection: 'row',
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 17,
  },
});