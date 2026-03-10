import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { ShoppingBag, Minus, Plus, Trash2 } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import axios from "axios";
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Bag() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();
  const [bag, setBag] = useState<any[]>([]);
  
  useEffect(() => {
    if (user) {
      fetchBagItems();
    }
  }, [user]);

  const fetchBagItems = async () => {
    try {
      setIsLoading(true);
      
      // Get token from AsyncStorage
      const token = await AsyncStorage.getItem('token');
      
      if (!token) {
        console.log('No token found');
        return;
      }

      // FIXED: Correct endpoint with authentication
      const response = await axios.get(
        `http://192.168.0.151:5000/api/bag`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      
      console.log('Bag response:', response.data);
      setBag(response.data || []);
    } catch (error: any) {
      console.log('Bag fetch error:', error.response?.data || error.message);
      // If 401 (unauthorized), clear token
      if (error.response?.status === 401) {
        await AsyncStorage.removeItem('token');
        await AsyncStorage.removeItem('user');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (itemId: any) => {
    try {
      const token = await AsyncStorage.getItem('token');
      
      if (!token) {
        console.log('No token found');
        return;
      }

      // FIXED: Correct delete endpoint
      await axios.delete(
        `http://192.168.0.151:5000/api/bag/${itemId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      
      // Refresh bag items after delete
      fetchBagItems();
    } catch (error: any) {
      console.log('Delete error:', error.response?.data || error.message);
    }
  };

  const handleQuantityUpdate = async (itemId: any, newQuantity: number) => {
    if (newQuantity < 1) return;
    
    try {
      const token = await AsyncStorage.getItem('token');
      
      if (!token) {
        console.log('No token found');
        return;
      }

      // Note: You might need to implement an update endpoint
      // For now, let's just update locally
      setBag(prevBag => 
        prevBag.map(item => 
          item._id === itemId ? { ...item, quantity: newQuantity } : item
        )
      );
      
      console.log('Quantity updated locally. Add PATCH/PUT endpoint in backend.');
    } catch (error: any) {
      console.log('Update quantity error:', error);
    }
  };

  const handleProductPress = (productId: string) => {
    router.push(`/product/${productId}`);
  };

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Shopping Bag</Text>
        </View>
        <View style={styles.emptyState}>
          <ShoppingBag size={64} color="#ff3f6c" />
          <Text style={styles.emptyTitle}>Please login to view your bag</Text>
          <TouchableOpacity
            style={styles.loginButton}
            onPress={() => router.push("/login")}
          >
            <Text style={styles.loginButtonText}>LOGIN</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#ff3f6c" />
      </View>
    );
  }

  const total = bag.reduce(
    (sum: number, item: any) => sum + (item.productId?.price || 0) * (item.quantity || 1),
    0
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Shopping Bag</Text>
      </View>

      <ScrollView style={styles.content}>
        {bag.length === 0 ? (
          <View style={styles.emptyBag}>
            <ShoppingBag size={64} color="#ccc" />
            <Text style={styles.emptyBagText}>Your bag is empty</Text>
            <TouchableOpacity
              style={styles.shopButton}
              onPress={() => router.push("/")}
            >
              <Text style={styles.shopButtonText}>CONTINUE SHOPPING</Text>
            </TouchableOpacity>
          </View>
        ) : (
          bag.map((item: any) => (
            <TouchableOpacity
              key={item._id}
              style={styles.bagItem}
              onPress={() => handleProductPress(item.productId?._id)}
            >
              <Image
                source={{ uri: item.productId?.images?.[0] || 'https://via.placeholder.com/100x120' }}
                style={styles.itemImage}
              />
              <View style={styles.itemInfo}>
                <Text style={styles.brandName}>{item.productId?.brand || 'Unknown Brand'}</Text>
                <Text style={styles.itemName}>{item.productId?.name || 'Unknown Product'}</Text>
                <Text style={styles.itemSize}>Size: {item.size || 'M'}</Text>
                <Text style={styles.itemPrice}>₹{item.productId?.price || '0'}</Text>

                <View style={styles.quantityContainer}>
                  <TouchableOpacity 
                    style={styles.quantityButton}
                    onPress={() => handleQuantityUpdate(item._id, (item.quantity || 1) - 1)}
                  >
                    <Minus size={20} color="#3e3e3e" />
                  </TouchableOpacity>
                  <Text style={styles.quantity}>{item.quantity || 1}</Text>
                  <TouchableOpacity 
                    style={styles.quantityButton}
                    onPress={() => handleQuantityUpdate(item._id, (item.quantity || 1) + 1)}
                  >
                    <Plus size={20} color="#3e3e3e" />
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.removeButton} 
                    onPress={() => handleDelete(item._id)}
                  >
                    <Trash2 size={20} color="#ff3f6c" />
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {bag.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.totalContainer}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalAmount}>₹{total}</Text>
          </View>
          <TouchableOpacity
            style={styles.checkoutButton}
            onPress={() => router.push("/checkout")}
          >
            <Text style={styles.checkoutButtonText}>PLACE ORDER</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    padding: 15,
    paddingTop: 50,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#3e3e3e",
  },
  content: {
    flex: 1,
    padding: 15,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyBag: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 50,
  },
  emptyBagText: {
    fontSize: 18,
    color: "#666",
    marginTop: 20,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    color: "#3e3e3e",
    marginTop: 20,
    marginBottom: 20,
  },
  loginButton: {
    backgroundColor: "#ff3f6c",
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 10,
  },
  loginButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  shopButton: {
    backgroundColor: "#ff3f6c",
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 20,
  },
  shopButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  bagItem: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 10,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: "hidden",
  },
  itemImage: {
    width: 100,
    height: 120,
    resizeMode: "cover",
  },
  itemInfo: {
    flex: 1,
    padding: 15,
    justifyContent: "center",
  },
  brandName: {
    fontSize: 14,
    color: "#666",
    marginBottom: 5,
  },
  itemName: {
    fontSize: 16,
    color: "#3e3e3e",
    marginBottom: 5,
    flexWrap: "wrap",
  },
  itemSize: {
    fontSize: 14,
    color: "#666",
    marginBottom: 5,
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#3e3e3e",
    marginBottom: 10,
  },
  quantityContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  quantityButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#f5f5f5",
    justifyContent: "center",
    alignItems: "center",
  },
  quantity: {
    marginHorizontal: 15,
    fontSize: 16,
    minWidth: 20,
    textAlign: "center",
  },
  removeButton: {
    marginLeft: "auto",
    padding: 5,
  },
  footer: {
    padding: 15,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  totalContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  totalLabel: {
    fontSize: 16,
    color: "#3e3e3e",
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#3e3e3e",
  },
  checkoutButton: {
    backgroundColor: "#ff3f6c",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  checkoutButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});