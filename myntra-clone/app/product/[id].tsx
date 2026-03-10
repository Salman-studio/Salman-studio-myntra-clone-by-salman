import { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Heart, ShoppingBag, Share2 } from "lucide-react-native";
import React from "react";
import { useAuth } from "@/context/AuthContext";
import api from "@/utils/api";

export default function ProductDetails() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [selectedSize, setSelectedSize] = useState("");
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const autoScrollTimer = useRef<NodeJS.Timeout | null>(null);
  const { user, signOut } = useAuth();
  const [product, setProduct] = useState<any>(null);
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [isInBag, setIsInBag] = useState(false);
  const [wishlistItems, setWishlistItems] = useState<any[]>([]);
  const [bagItems, setBagItems] = useState<any[]>([]);

  useEffect(() => {
    fetchProduct();
    if (user) {
      fetchWishlist();
      fetchBag();
    }
  }, [id, user]);

  const fetchProduct = async () => {
    try {
      setIsLoading(true);
      // Use api instance for public product endpoint
      const response = await api.get(`/product/${id}`);
      setProduct(response);
    } catch (error: any) {
      console.log("Product fetch error:", error);
      Alert.alert("Error", "Failed to load product details");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchWishlist = async () => {
    if (!user) return;
    
    try {
      const response = await api.get("/wishlist");
      
      // Handle different response formats
      let wishlistData: any[] = [];
      if (Array.isArray(response)) {
        wishlistData = response;
      } else if (response && response.data && Array.isArray(response.data)) {
        wishlistData = response.data;
      }
      
      setWishlistItems(wishlistData);
      
      // Check if current product is in wishlist
      const found = wishlistData.find((item: any) => 
        item.productId?._id === id || item.productId === id
      );
      setIsInWishlist(!!found);
    } catch (error: any) {
      console.log("Fetch wishlist error:", error);
      setWishlistItems([]);
      setIsInWishlist(false);
      
      if (error.status === 401) {
        Alert.alert("Session Expired", "Please login again", [
          {
            text: "Login",
            onPress: () => {
              signOut();
              router.push("/login");
            }
          }
        ]);
      }
    }
  };

  const fetchBag = async () => {
    if (!user) return;
    
    try {
      const response = await api.get("/bag");
      
      // Handle different response formats
      let bagData: any[] = [];
      if (Array.isArray(response)) {
        bagData = response;
      } else if (response && response.data && Array.isArray(response.data)) {
        bagData = response.data;
      }
      
      setBagItems(bagData);
      
      // Check if current product is in bag for selected size
      if (selectedSize) {
        const found = bagData.find((item: any) => 
          (item.productId?._id === id || item.productId === id) && item.size === selectedSize
        );
        setIsInBag(!!found);
      }
    } catch (error: any) {
      console.log("Fetch bag error:", error);
      setBagItems([]);
      setIsInBag(false);
      
      if (error.status === 401) {
        Alert.alert("Session Expired", "Please login again", [
          {
            text: "Login",
            onPress: () => {
              signOut();
              router.push("/login");
            }
          }
        ]);
      }
    }
  };

  const startAutoScroll = () => {
    autoScrollTimer.current = setInterval(() => {
      if (product && scrollViewRef.current) {
        const nextIndex = (currentImageIndex + 1) % product.images.length;
        scrollViewRef.current.scrollTo({
          x: nextIndex * width,
          animated: true,
        });
        setCurrentImageIndex(nextIndex);
      }
    }, 3000) as unknown as NodeJS.Timeout;
  };

  useEffect(() => {
    if (product) {
      startAutoScroll();
    }

    return () => {
      if (autoScrollTimer.current) {
        clearInterval(autoScrollTimer.current);
        autoScrollTimer.current = null;
      }
    };
  }, [product, currentImageIndex]);

  useEffect(() => {
    if (user && selectedSize) {
      // Check if the selected size is already in bag
      const found = bagItems.find((item: any) => 
        (item.productId?._id === id || item.productId === id) && item.size === selectedSize
      );
      setIsInBag(!!found);
    }
  }, [selectedSize, bagItems, user, id]);

  if (!product && !isLoading) {
    return (
      <View style={styles.container}>
        <Text style={styles.notFoundText}>Product not found</Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }
  
  const handleAddToWishlist = async () => {
    if (!user) {
      Alert.alert(
        "Login Required",
        "Please login to add items to your wishlist",
        [
          {
            text: "Cancel",
            style: "cancel"
          },
          {
            text: "Login",
            onPress: () => router.push("/login")
          }
        ]
      );
      return;
    }

    try {
      setWishlistLoading(true);
      
      if (isInWishlist) {
        // Find the wishlist item to remove
        const wishlistItem = wishlistItems.find((item: any) => 
          item.productId?._id === id || item.productId === id
        );
        
        if (wishlistItem) {
          await api.delete(`/wishlist/${wishlistItem._id}`);
          
          // Update local state
          const updatedWishlist = wishlistItems.filter(item => 
            item.productId?._id !== id && item.productId !== id
          );
          setWishlistItems(updatedWishlist);
          setIsInWishlist(false);
          
          Alert.alert("Success", "Removed from wishlist");
        }
      } else {
        // Add to wishlist
        await api.post("/wishlist", { productId: id });
        
        // Update local state
        const newWishlistItem = {
          _id: Date.now().toString(), // Temporary ID
          productId: { _id: id },
          createdAt: new Date().toISOString()
        };
        setWishlistItems([...wishlistItems, newWishlistItem]);
        setIsInWishlist(true);
        
        Alert.alert("Success", "Added to wishlist!");
      }
    } catch (error: any) {
      console.log("Wishlist error:", error);
      
      let errorMessage = "Failed to update wishlist";
      if (error.status === 401 || error.message?.includes("token")) {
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
        Alert.alert("Error", error.message || errorMessage);
      }
    } finally {
      setWishlistLoading(false);
    }
  };
  
  const handleAddToBag = async () => {
    if (!user) {
      Alert.alert(
        "Login Required",
        "Please login to add items to your bag",
        [
          {
            text: "Cancel",
            style: "cancel"
          },
          {
            text: "Login",
            onPress: () => router.push("/login")
          }
        ]
      );
      return;
    }

    if (!selectedSize) {
      Alert.alert("Select Size", "Please select a size before adding to bag");
      return;
    }
    
    if (isInBag) {
      Alert.alert(
        "Already in Bag",
        "This item is already in your shopping bag",
        [
          {
            text: "Continue Shopping",
            style: "cancel"
          },
          {
            text: "View Bag",
            onPress: () => router.push("/bag")
          }
        ]
      );
      return;
    }
    
    try {
      setLoading(true);
      
      await api.post("/bag", {
        productId: id,
        size: selectedSize,
        quantity: 1,
      });
      
      // Update local state
      const newBagItem = {
        _id: Date.now().toString(), // Temporary ID
        productId: { _id: id },
        size: selectedSize,
        quantity: 1,
        createdAt: new Date().toISOString()
      };
      setBagItems([...bagItems, newBagItem]);
      setIsInBag(true);
      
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
      if (error.status === 401 || error.message?.includes("token")) {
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
        Alert.alert("Error", error.message || errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleScroll = (event: any) => {
    const contentOffset = event.nativeEvent.contentOffset;
    const imageIndex = Math.round(contentOffset.x / width);
    setCurrentImageIndex(imageIndex);

    if (autoScrollTimer.current) {
      clearInterval(autoScrollTimer.current);
      startAutoScroll();
    }
  };

  const handleShare = async () => {
    Alert.alert(
      "Share Product",
      "Share this product with friends",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Copy Link",
          onPress: async () => {
            // In a real app, you'd copy the link to clipboard
            Alert.alert("Copied", "Product link copied to clipboard");
          }
        }
      ]
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#ff3f6c" />
        <Text style={styles.loadingText}>Loading product details...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header with Back Button */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            style={styles.backButtonSmall}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonTextSmall}>←</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.shareButton}
            onPress={handleShare}
          >
            <Share2 size={20} color="#3e3e3e" />
          </TouchableOpacity>
        </View>

        {/* Image Carousel */}
        <View style={styles.carouselContainer}>
          <ScrollView
            ref={scrollViewRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
          >
            {product.images.map((image: any, index: any) => (
              <Image
                key={index}
                source={{ uri: image }}
                style={[styles.productImage, { width }]}
                resizeMode="cover"
                onError={() => console.log("Failed to load image", index)}
              />
            ))}
          </ScrollView>
          <View style={styles.pagination}>
            {product.images.map((_: any, index: any) => (
              <View
                key={index}
                style={[
                  styles.paginationDot,
                  currentImageIndex === index && styles.paginationDotActive,
                ]}
              />
            ))}
          </View>
        </View>

        {/* Product Details */}
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.titleContainer}>
              <Text style={styles.brand}>{product.brand}</Text>
              <Text style={styles.name}>{product.name}</Text>
            </View>
            <TouchableOpacity
              style={styles.wishlistButton}
              onPress={handleAddToWishlist}
              disabled={wishlistLoading}
            >
              {wishlistLoading ? (
                <ActivityIndicator size="small" color="#ff3f6c" />
              ) : (
                <Heart
                  size={24}
                  color={isInWishlist ? "#ff3f6c" : "#ccc"}
                  fill={isInWishlist ? "#ff3f6c" : "none"}
                />
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.priceContainer}>
            <Text style={styles.price}>₹{product.price}</Text>
            {product.discount && (
              <Text style={styles.discount}>{product.discount}</Text>
            )}
            {product.originalPrice && (
              <Text style={styles.originalPrice}>₹{product.originalPrice}</Text>
            )}
          </View>

          {product.rating && (
            <View style={styles.ratingContainer}>
              <Text style={styles.rating}>⭐ {product.rating}/5</Text>
              <Text style={styles.reviewCount}>({product.reviewCount || 0} reviews)</Text>
            </View>
          )}

          <Text style={styles.description}>{product.description}</Text>

          {/* Size Selection */}
          <View style={styles.sizeSection}>
            <View style={styles.sizeHeader}>
              <Text style={styles.sizeTitle}>Select Size</Text>
              {selectedSize && isInBag && (
                <Text style={styles.inBagText}>✓ Added to Bag</Text>
              )}
            </View>
            <View style={styles.sizeGrid}>
              {product.sizes.map((size: any) => (
                <TouchableOpacity
                  key={size}
                  style={[
                    styles.sizeButton,
                    selectedSize === size && styles.selectedSize,
                    selectedSize === size && isInBag && styles.inBagSize,
                  ]}
                  onPress={() => setSelectedSize(size)}
                  disabled={isInBag && selectedSize === size}
                >
                  <Text
                    style={[
                      styles.sizeText,
                      selectedSize === size && styles.selectedSizeText,
                      selectedSize === size && isInBag && styles.inBagSizeText,
                    ]}
                  >
                    {size}
                  </Text>
                  {selectedSize === size && isInBag && (
                    <View style={styles.checkmark}>
                      <Text style={styles.checkmarkText}>✓</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Product Details */}
          {product.details && (
            <View style={styles.detailsSection}>
              <Text style={styles.detailsTitle}>Product Details</Text>
              <Text style={styles.detailsText}>{product.details}</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Fixed Footer with Add to Bag Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.addToBagButton,
            (!selectedSize || isInBag) && styles.disabledButton,
          ]}
          onPress={handleAddToBag}
          disabled={loading || !selectedSize || isInBag}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <ShoppingBag size={20} color="#fff" />
              <Text style={styles.addToBagText}>
                {isInBag ? "ADDED TO BAG" : "ADD TO BAG"}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  loadingText: {
    marginTop: 10,
    color: "#666",
  },
  notFoundText: {
    fontSize: 18,
    color: "#666",
    textAlign: "center",
    marginTop: 100,
  },
  backButton: {
    marginTop: 20,
    backgroundColor: "#ff3f6c",
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
    alignSelf: "center",
  },
  backButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  topHeader: {
    position: "absolute",
    top: 50,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    zIndex: 10,
  },
  backButtonSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    justifyContent: "center",
    alignItems: "center",
  },
  backButtonTextSmall: {
    fontSize: 20,
    color: "#3e3e3e",
  },
  shareButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    justifyContent: "center",
    alignItems: "center",
  },
  carouselContainer: {
    position: "relative",
  },
  productImage: {
    height: 450,
  },
  pagination: {
    position: "absolute",
    bottom: 16,
    flexDirection: "row",
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255, 255, 255, 0.5)",
    marginHorizontal: 4,
  },
  paginationDotActive: {
    backgroundColor: "#fff",
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  content: {
    padding: 20,
    paddingBottom: 100, // Extra padding for fixed footer
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 15,
  },
  titleContainer: {
    flex: 1,
    marginRight: 10,
  },
  brand: {
    fontSize: 16,
    color: "#666",
    marginBottom: 5,
    fontWeight: "500",
  },
  name: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#3e3e3e",
    lineHeight: 28,
  },
  wishlistButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#f5f5f5",
    justifyContent: "center",
    alignItems: "center",
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  price: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#3e3e3e",
    marginRight: 10,
  },
  discount: {
    fontSize: 18,
    color: "#ff3f6c",
    fontWeight: "600",
    marginRight: 10,
  },
  originalPrice: {
    fontSize: 16,
    color: "#999",
    textDecorationLine: "line-through",
  },
  ratingContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  rating: {
    fontSize: 14,
    color: "#ffb800",
    fontWeight: "600",
    marginRight: 5,
  },
  reviewCount: {
    fontSize: 14,
    color: "#666",
  },
  description: {
    fontSize: 16,
    color: "#666",
    lineHeight: 24,
    marginBottom: 25,
  },
  sizeSection: {
    marginBottom: 25,
  },
  sizeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  sizeTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#3e3e3e",
  },
  inBagText: {
    fontSize: 14,
    color: "#00a850",
    fontWeight: "500",
  },
  sizeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  sizeButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "#ddd",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  selectedSize: {
    borderColor: "#ff3f6c",
    backgroundColor: "#fff4f4",
  },
  inBagSize: {
    borderColor: "#00a850",
    backgroundColor: "#f0fff4",
  },
  sizeText: {
    fontSize: 16,
    color: "#3e3e3e",
    fontWeight: "500",
  },
  selectedSizeText: {
    color: "#ff3f6c",
  },
  inBagSizeText: {
    color: "#00a850",
  },
  checkmark: {
    position: "absolute",
    top: -5,
    right: -5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#00a850",
    justifyContent: "center",
    alignItems: "center",
  },
  checkmarkText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
  },
  detailsSection: {
    marginBottom: 20,
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#3e3e3e",
    marginBottom: 10,
  },
  detailsText: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 15,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 5,
  },
  addToBagButton: {
    backgroundColor: "#ff3f6c",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    borderRadius: 10,
    gap: 10,
  },
  disabledButton: {
    backgroundColor: "#ccc",
  },
  addToBagText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});