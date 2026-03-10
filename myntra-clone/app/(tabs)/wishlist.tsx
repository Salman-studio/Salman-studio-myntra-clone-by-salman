import { useAuth } from "@/context/AuthContext";
import { useRouter } from "expo-router";
import { Heart, Trash2, ShoppingBag } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";
import api from "@/utils/api";

export default function Wishlist() {
  const router = useRouter();
  const { user, signOut, isLoading: authLoading } = useAuth(); // Add authLoading
  const [wishlist, setWishlist] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true); // Start with true
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [addingToBagId, setAddingToBagId] = useState<string | null>(null);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  
  useEffect(() => {
    console.log("🔍 Wishlist component mounted");
    console.log("User state:", user ? "Logged in" : "Not logged in");
    
    if (user && !authLoading) {
      console.log("🔄 Starting initial wishlist fetch");
      fetchWishlist();
    } else if (!user && !authLoading) {
      console.log("👤 No user, clearing wishlist");
      setWishlist([]);
      setIsLoading(false);
    }
  }, [user, authLoading]); // Add authLoading to dependencies

  const fetchWishlist = async () => {
    try {
      console.log("📡 Fetching wishlist from API...");
      setIsLoading(true);
      
      const wishlistData = await api.get("/wishlist");
      console.log("✅ Wishlist API response received");
      console.log("Response type:", typeof wishlistData);
      console.log("Is array?", Array.isArray(wishlistData));
      console.log("Data:", wishlistData);
      
      if (Array.isArray(wishlistData)) {
        console.log(`🎉 Found ${wishlistData.length} wishlist items`);
        setWishlist(wishlistData);
      } else {
        console.log("⚠️ Unexpected response format");
        console.log("Actual response:", JSON.stringify(wishlistData, null, 2));
        setWishlist([]);
      }
      
      setInitialLoadComplete(true);
    } catch (error: any) {
      console.log("❌ Wishlist fetch error:", error);
      
      let errorMessage = "Failed to load wishlist";
      if (error.status === 401) {
        errorMessage = "Your session has expired. Please login again.";
        Alert.alert("Session Expired", errorMessage, [
          {
            text: "Login",
            onPress: () => {
              signOut();
              router.push("/login");
            }
          }
        ]);
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      Alert.alert("Error", errorMessage);
      setWishlist([]);
    } finally {
      console.log("🏁 Wishlist fetch complete");
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    console.log("🔃 Manual refresh triggered");
    setRefreshing(true);
    fetchWishlist();
  };

  const handleDelete = async (itemId: any, productName: string = "item") => {
    try {
      setDeletingId(itemId);
      
      Alert.alert(
        "Remove from Wishlist",
        `Are you sure you want to remove "${productName}" from your wishlist?`,
        [
          {
            text: "Cancel",
            style: "cancel",
            onPress: () => setDeletingId(null)
          },
          {
            text: "Remove",
            style: "destructive",
            onPress: async () => {
              try {
                await api.delete(`/wishlist/${itemId}`);
                
                setWishlist(prev => prev.filter(item => item._id !== itemId));
                
                Alert.alert("Success", "Removed from wishlist");
              } catch (error) {
                throw error;
              }
            }
          }
        ]
      );
    } catch (error: any) {
      console.log('Delete error:', error);
      
      let errorMessage = "Failed to remove item";
      if (error.status === 401) {
        errorMessage = "Session expired. Please login again.";
        Alert.alert("Session Expired", errorMessage, [
          {
            text: "Login",
            onPress: () => {
              signOut();
              router.push("/login");
            }
          }
        ]);
      } else {
        Alert.alert("Error", errorMessage);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleProductPress = (productId: string) => {
    router.push(`/product/${productId}`);
  };

  const handleMoveToBag = async (productId: string, itemId: string, productName: string, size: string = "M") => {
    if (!user) {
      router.push("/login");
      return;
    }
    
    try {
      setAddingToBagId(itemId);
      
      Alert.alert(
        "Move to Bag",
        `Add "${productName}" to your shopping bag?`,
        [
          {
            text: "Cancel",
            style: "cancel",
            onPress: () => setAddingToBagId(null)
          },
          {
            text: "Add to Bag",
            onPress: async () => {
              try {
                await api.post("/bag", {
                  productId,
                  size: size,
                  quantity: 1,
                });
                
                await api.delete(`/wishlist/${itemId}`);
                
                setWishlist(prev => prev.filter(item => item._id !== itemId));
                
                Alert.alert(
                  "Success", 
                  "Added to bag!",
                  [
                    {
                      text: "Continue Shopping",
                      style: "cancel",
                    },
                    {
                      text: "View Bag",
                      onPress: () => router.push("/bag"),
                    },
                  ]
                );
              } catch (error: any) {
                console.log("Add to bag error:", error);
                
                let errorMessage = "Failed to add to bag";
                if (error.status === 401) {
                  errorMessage = "Session expired. Please login again.";
                  Alert.alert("Session Expired", errorMessage, [
                    {
                      text: "Login",
                      onPress: () => {
                        signOut();
                        router.push("/login");
                      }
                    }
                  ]);
                } else if (error.message?.includes("already in bag")) {
                  errorMessage = "Item is already in your bag";
                  Alert.alert("Already in Bag", errorMessage);
                } else {
                  Alert.alert("Error", errorMessage);
                }
              } finally {
                setAddingToBagId(null);
              }
            }
          }
        ]
      );
    } catch (error) {
      console.log("Move to bag error:", error);
      setAddingToBagId(null);
    }
  };

  // Handle auth loading state
  if (authLoading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#ff3f6c" />
        <Text style={styles.loadingText}>Checking authentication...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Wishlist</Text>
        </View>
        <View style={styles.emptyState}>
          <Heart size={64} color="#ff3f6c" />
          <Text style={styles.emptyTitle}>
            Please login to view your wishlist
          </Text>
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

  if (isLoading && !initialLoadComplete) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#ff3f6c" />
        <Text style={styles.loadingText}>Loading your wishlist...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Wishlist</Text>
        <View style={styles.headerInfo}>
          {wishlist.length > 0 && (
            <Text style={styles.itemCount}>{wishlist.length} item{wishlist.length !== 1 ? 's' : ''}</Text>
          )}
          <TouchableOpacity 
            style={styles.refreshButton}
            onPress={fetchWishlist}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#ff3f6c" />
            ) : (
              <Text style={styles.refreshText}>Refresh</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#ff3f6c"]}
            tintColor="#ff3f6c"
          />
        }
      >
        {/* Status Info */}
        <View style={styles.statusInfo}>
          <Text style={styles.statusText}>
            {isLoading ? "🔄 Loading..." : initialLoadComplete ? "✅ Loaded" : "⏳ Waiting..."}
          </Text>
          <Text style={styles.statusSubtext}>
            Last updated: {new Date().toLocaleTimeString()}
          </Text>
        </View>

        {wishlist.length === 0 ? (
          <View style={styles.emptyWishlist}>
            <Heart size={64} color="#ccc" />
            <Text style={styles.emptyWishlistText}>Your wishlist is empty</Text>
            <Text style={styles.emptySubtitle}>
              {initialLoadComplete 
                ? "Save items you love for later" 
                : "Loading your saved items..."}
            </Text>
            <TouchableOpacity
              style={styles.shopButton}
              onPress={() => router.push("/")}
            >
              <Text style={styles.shopButtonText}>SHOP NOW</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={fetchWishlist}
              disabled={isLoading}
            >
              <Text style={styles.retryButtonText}>
                {isLoading ? "Loading..." : "Retry Loading"}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          wishlist.map((item: any) => {
            const productId = item.productId?._id || item.productId;
            const productName = item.productId?.name || "Product";
            const brand = item.productId?.brand || "Brand";
            const price = item.productId?.price || 0;
            const discount = item.productId?.discount;
            const imageUrl = item.productId?.images?.[0] || item.productId?.image;
            
            return (
              <View key={item._id} style={styles.wishlistItem}>
                <TouchableOpacity
                  style={styles.itemContent}
                  onPress={() => handleProductPress(productId)}
                  activeOpacity={0.7}
                >
                  <Image
                    source={{ 
                      uri: imageUrl || 'https://via.placeholder.com/100x120',
                      cache: 'force-cache'
                    }}
                    style={styles.itemImage}
                    onError={() => console.log("Failed to load image")}
                  />
                  <View style={styles.itemInfo}>
                    <Text style={styles.brandName}>{brand}</Text>
                    <Text style={styles.itemName} numberOfLines={2}>
                      {productName}
                    </Text>
                    
                    <View style={styles.priceContainer}>
                      <Text style={styles.price}>₹{price}</Text>
                      {discount && (
                        <Text style={styles.discount}>{discount}</Text>
                      )}
                    </View>
                    
                    <View style={styles.actionButtons}>
                      <TouchableOpacity
                        style={styles.moveToBagButton}
                        onPress={() => handleMoveToBag(productId, item._id, productName, "M")}
                        disabled={deletingId === item._id || addingToBagId === item._id}
                      >
                        {addingToBagId === item._id ? (
                          <ActivityIndicator size="small" color="#fff" />
                        ) : (
                          <>
                            <ShoppingBag size={14} color="#fff" />
                            <Text style={styles.moveToBagText}>ADD TO BAG</Text>
                          </>
                        )}
                      </TouchableOpacity>
                      
                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => handleDelete(item._id, productName)}
                        disabled={deletingId === item._id || addingToBagId === item._id}
                      >
                        {deletingId === item._id ? (
                          <ActivityIndicator size="small" color="#ff3f6c" />
                        ) : (
                          <Trash2 size={18} color="#ff3f6c" />
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>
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
  loadingText: {
    marginTop: 10,
    color: "#666",
    fontSize: 14,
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
  headerInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 5,
  },
  itemCount: {
    fontSize: 14,
    color: "#666",
  },
  refreshButton: {
    paddingHorizontal: 15,
    paddingVertical: 6,
    backgroundColor: "#f0f0f0",
    borderRadius: 5,
    minWidth: 70,
    alignItems: "center",
  },
  refreshText: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
  },
  content: {
    flex: 1,
    padding: 15,
  },
  statusInfo: {
    backgroundColor: "#f8f9fa",
    borderRadius: 8,
    padding: 10,
    marginBottom: 15,
    alignItems: "center",
  },
  statusText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
    marginBottom: 3,
  },
  statusSubtext: {
    fontSize: 11,
    color: "#888",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyWishlist: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 80,
  },
  emptyWishlistText: {
    fontSize: 18,
    color: "#666",
    marginTop: 20,
    marginBottom: 10,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#999",
    marginBottom: 20,
    textAlign: "center",
  },
  emptyTitle: {
    fontSize: 18,
    color: "#3e3e3e",
    marginTop: 20,
    marginBottom: 20,
    textAlign: "center",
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
    marginTop: 10,
    marginBottom: 15,
  },
  shopButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  retryButton: {
    backgroundColor: "#f0f0f0",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  retryButtonText: {
    color: "#666",
    fontSize: 13,
    fontWeight: "500",
  },
  wishlistItem: {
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
    borderWidth: 1,
    borderColor: "#f0f0f0",
  },
  itemContent: {
    flexDirection: "row",
    padding: 12,
  },
  itemImage: {
    width: 100,
    height: 120,
    resizeMode: "cover",
    backgroundColor: "#f5f5f5",
    borderRadius: 5,
  },
  itemInfo: {
    flex: 1,
    paddingLeft: 15,
    justifyContent: "space-between",
  },
  brandName: {
    fontSize: 14,
    color: "#666",
    marginBottom: 5,
  },
  itemName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#3e3e3e",
    marginBottom: 8,
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  price: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#3e3e3e",
    marginRight: 10,
  },
  discount: {
    fontSize: 14,
    color: "#ff3f6c",
    fontWeight: "600",
  },
  actionButtons: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  moveToBagButton: {
    backgroundColor: "#ff3f6c",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
    gap: 6,
    flex: 1,
    marginRight: 10,
    justifyContent: "center",
  },
  moveToBagText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "bold",
  },
  deleteButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f5f5f5",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#eee",
  },
});