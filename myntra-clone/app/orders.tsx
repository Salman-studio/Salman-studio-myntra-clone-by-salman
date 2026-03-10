import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Package,
  ChevronRight,
  MapPin,
  Truck,
  CreditCard,
  Calendar,
  ShoppingBag,
  DollarSign,
  PackageCheck,
  ChevronDown,
  ChevronUp,
} from "lucide-react-native";
import React from "react";
import { useAuth } from "@/context/AuthContext";
import api from "@/utils/api";

// Define proper types
interface OrderItem {
  _id: string;
  productId: {
    _id: string;
    name: string;
    brand: string;
    images: string[] | string;
    price: number;
  };
  size: string;
  quantity: number;
  price: number;
}

interface Tracking {
  number?: string;
  carrier?: string;
  estimatedDelivery?: string;
  timeline?: Array<{
    status: string;
    location: string;
    timestamp: string;
  }>;
}

interface Order {
  _id: string;
  orderNumber?: string;
  date: string;
  createdAt: string;
  status: string;
  items: OrderItem[];
  shippingAddress: string;
  paymentMethod: string;
  subtotal: number;
  shippingFee: number;
  tax: number;
  discount: number;
  total: number;
  tracking?: Tracking;
}

interface ApiResponse {
  success: boolean;
  data?: Order[];
  message?: string;
}

export default function Orders() {
  const router = useRouter();
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);

  const fetchOrders = async () => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      const response = await api.get("/order/user") as unknown as ApiResponse;
      
      if (response.success) {
        const ordersWithCalculations = (response.data || []).map(order => ({
          ...order,
          subtotal: calculateSubtotal(order.items),
          shippingFee: order.shippingFee || 0,
          tax: order.tax || 0,
          discount: order.discount || 0,
          total: order.total || calculateTotal(order.items, order.shippingFee || 0, order.tax || 0, order.discount || 0),
          orderNumber: order.orderNumber || `ORD-${order._id.slice(-8).toUpperCase()}`,
          tracking: order.tracking || undefined,
        }));
        setOrders(ordersWithCalculations);
      } else {
        Alert.alert("Error", response.message || "Failed to fetch orders");
      }
    } catch (error: any) {
      console.error("Fetch orders error:", error);
      Alert.alert("Error", error.message || "Failed to load orders. Please try again.");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const calculateSubtotal = (items: OrderItem[]): number => {
    return items.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const calculateTotal = (
    items: OrderItem[], 
    shippingFee: number, 
    tax: number, 
    discount: number
  ): number => {
    const subtotal = calculateSubtotal(items);
    return subtotal + shippingFee + tax - discount;
  };

  const toggleOrderDetails = (orderId: string) => {
    setExpandedOrder(expandedOrder === orderId ? null : orderId);
  };

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case "delivered":
        return PackageCheck;
      case "shipped":
      case "in transit":
        return Truck;
      case "processing":
        return Package;
      default:
        return ShoppingBag;
    }
  };

  // Helper function to safely get timeline
  const getTimeline = (order: Order) => {
    return order.tracking?.timeline || [];
  };

  // Helper function to check if tracking exists
  const hasTracking = (order: Order) => {
    return !!order.tracking;
  };

  if (isLoading && !refreshing) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#ff3f6c" />
        <Text style={styles.loadingText}>Loading your orders...</Text>
      </View>
    );
  }

  if (orders.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Orders</Text>
        </View>
        <ScrollView
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={styles.emptyContainer}
        >
          <View style={styles.emptyIllustration}>
            <Package size={80} color="#d1d5db" />
          </View>
          <Text style={styles.emptyTitle}>No orders yet</Text>
          <Text style={styles.emptyDescription}>
            When you place orders, they will appear here
          </Text>
          <TouchableOpacity
            style={styles.browseButton}
            onPress={() => router.push("/(tabs)")}
          >
            <Text style={styles.browseButtonText}>Start Shopping</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Orders</Text>
        <Text style={styles.headerSubtitle}>
          {orders.length} order{orders.length !== 1 ? 's' : ''}
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {orders.map((order) => {
          const StatusIcon = getStatusIcon(order.status);
          const statusColor = getStatusColor(order.status);
          const itemsCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
          const timeline = getTimeline(order);
          const hasTimeline = timeline.length > 0;
          
          return (
            <View key={order._id} style={styles.orderCard}>
              {/* Order Header */}
              <TouchableOpacity
                style={styles.orderHeader}
                onPress={() => toggleOrderDetails(order._id)}
                activeOpacity={0.7}
              >
                <View style={styles.orderHeaderLeft}>
                  <View style={styles.orderNumberContainer}>
                    <ShoppingBag size={16} color="#666" />
                    <Text style={styles.orderNumber}>
                      {order.orderNumber}
                    </Text>
                  </View>
                  <View style={styles.orderDateContainer}>
                    <Calendar size={14} color="#999" />
                    <Text style={styles.orderDate}>
                      {new Date(order.date || order.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.orderHeaderRight}>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: `${statusColor.background}20` }
                  ]}>
                    <StatusIcon size={14} color={statusColor.color} />
                    <Text style={[styles.statusText, { color: statusColor.color }]}>
                      {order.status || "Processing"}
                    </Text>
                  </View>
                  {expandedOrder === order._id ? (
                    <ChevronUp size={20} color="#666" />
                  ) : (
                    <ChevronDown size={20} color="#666" />
                  )}
                </View>
              </TouchableOpacity>

              {/* Order Items Preview */}
              <View style={styles.itemsPreview}>
                {order.items.slice(0, 2).map((item, index) => (
                  <View key={item._id || index} style={styles.previewItem}>
                    <Image
                      source={{ 
                        uri: item.productId?.images?.[0] || 
                             (typeof item.productId?.images === 'string' ? item.productId.images : "https://via.placeholder.com/80x100")
                      }}
                      style={styles.previewImage}
                    />
                    <View style={styles.previewInfo}>
                      <Text style={styles.previewBrand}>
                        {item.productId?.brand || "Brand"}
                      </Text>
                      <Text style={styles.previewName} numberOfLines={1}>
                        {item.productId?.name || "Product"}
                      </Text>
                      <Text style={styles.previewDetails}>
                        Size: {item.size || "N/A"} • Qty: {item.quantity}
                      </Text>
                    </View>
                    <Text style={styles.previewPrice}>
                      ₹{item.price * item.quantity}
                    </Text>
                  </View>
                ))}
                
                {order.items.length > 2 && (
                  <View style={styles.moreItems}>
                    <Text style={styles.moreItemsText}>
                      +{order.items.length - 2} more item{order.items.length - 2 !== 1 ? 's' : ''}
                    </Text>
                  </View>
                )}
              </View>

              {/* Order Summary */}
              <View style={styles.orderSummary}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Items ({itemsCount})</Text>
                  <Text style={styles.summaryValue}>₹{order.subtotal.toFixed(2)}</Text>
                </View>
                {order.discount > 0 && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Discount</Text>
                    <Text style={[styles.summaryValue, styles.discountText]}>
                      -₹{order.discount.toFixed(2)}
                    </Text>
                  </View>
                )}
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Shipping</Text>
                  <Text style={styles.summaryValue}>
                    {order.shippingFee > 0 ? `₹${order.shippingFee.toFixed(2)}` : "Free"}
                  </Text>
                </View>
                {order.tax > 0 && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Tax</Text>
                    <Text style={styles.summaryValue}>₹{order.tax.toFixed(2)}</Text>
                  </View>
                )}
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalAmount}>₹{order.total.toFixed(2)}</Text>
                </View>
              </View>

              {/* Expanded Details */}
              {expandedOrder === order._id && (
                <View style={styles.expandedDetails}>
                  {/* Shipping Address */}
                  <View style={styles.detailCard}>
                    <View style={styles.detailHeader}>
                      <MapPin size={18} color="#ff3f6c" />
                      <Text style={styles.detailTitle}>Shipping Address</Text>
                    </View>
                    <Text style={styles.detailText}>
                      {order.shippingAddress || "Address not specified"}
                    </Text>
                  </View>

                  {/* Payment Method */}
                  <View style={styles.detailCard}>
                    <View style={styles.detailHeader}>
                      <CreditCard size={18} color="#ff3f6c" />
                      <Text style={styles.detailTitle}>Payment Method</Text>
                    </View>
                    <Text style={styles.detailText}>
                      {order.paymentMethod || "Not specified"}
                    </Text>
                  </View>

                  {/* Tracking Information - Only show if tracking exists */}
                  {hasTracking(order) && (
                    <View style={styles.detailCard}>
                      <View style={styles.detailHeader}>
                        <Truck size={18} color="#ff3f6c" />
                        <Text style={styles.detailTitle}>Tracking Information</Text>
                      </View>
                      <View style={styles.trackingCard}>
                        <View style={styles.trackingRow}>
                          <Text style={styles.trackingLabel}>Tracking Number:</Text>
                          <Text style={styles.trackingValue}>
                            {order.tracking?.number || "N/A"}
                          </Text>
                        </View>
                        <View style={styles.trackingRow}>
                          <Text style={styles.trackingLabel}>Carrier:</Text>
                          <Text style={styles.trackingValue}>
                            {order.tracking?.carrier || "N/A"}
                          </Text>
                        </View>
                        <View style={styles.trackingRow}>
                          <Text style={styles.trackingLabel}>Est. Delivery:</Text>
                          <Text style={styles.trackingValue}>
                            {order.tracking?.estimatedDelivery ? 
                              new Date(order.tracking.estimatedDelivery).toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric'
                              }) : 
                              "N/A"}
                          </Text>
                        </View>
                      </View>

                      {/* Timeline */}
                      {hasTimeline && (
                        <View style={styles.timeline}>
                          <Text style={styles.timelineTitle}>Delivery Updates</Text>
                          {timeline.map((event, index) => (
                            <View key={index} style={styles.timelineItem}>
                              <View style={styles.timelineDotContainer}>
                                <View style={[
                                  styles.timelineDot,
                                  index === 0 && styles.timelineDotActive
                                ]} />
                                {index !== timeline.length - 1 && (
                                  <View style={styles.timelineLine} />
                                )}
                              </View>
                              <View style={styles.timelineContent}>
                                <Text style={styles.timelineStatus}>
                                  {event.status}
                                </Text>
                                <Text style={styles.timelineLocation}>
                                  {event.location}
                                </Text>
                                <Text style={styles.timelineTime}>
                                  {new Date(event.timestamp).toLocaleString('en-US', {
                                    hour: 'numeric',
                                    minute: '2-digit',
                                    month: 'short',
                                    day: 'numeric'
                                  })}
                                </Text>
                              </View>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  )}

                  {/* Action Buttons */}
                  <View style={styles.actionButtons}>
                    <TouchableOpacity style={styles.secondaryButton}>
                      <Text style={styles.secondaryButtonText}>Need Help?</Text>
                    </TouchableOpacity>
                    {order.status?.toLowerCase() === 'delivered' && (
                      <TouchableOpacity style={styles.primaryButton}>
                        <Text style={styles.primaryButtonText}>Reorder</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}
            </View>
          );
        })}
        
        <View style={styles.footerSpace} />
      </ScrollView>
    </View>
  );
}

// Helper function to get status colors
const getStatusColor = (status: string) => {
  switch (status?.toLowerCase()) {
    case "delivered":
      return { background: "#10b981", color: "#10b981" };
    case "processing":
      return { background: "#f59e0b", color: "#f59e0b" };
    case "shipped":
      return { background: "#3b82f6", color: "#3b82f6" };
    case "in transit":
      return { background: "#8b5cf6", color: "#8b5cf6" };
    case "out for delivery":
      return { background: "#22c55e", color: "#22c55e" };
    case "cancelled":
      return { background: "#ef4444", color: "#ef4444" };
    default:
      return { background: "#6b7280", color: "#6b7280" };
  }
};

const styles = StyleSheet.create({
  // ... (styles remain exactly the same as before)
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#64748b",
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1e293b",
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#64748b",
  },
  content: {
    flex: 1,
  },
  orderCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    overflow: "hidden",
  },
  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#fff",
  },
  orderHeaderLeft: {
    flex: 1,
  },
  orderNumberContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1e293b",
    marginLeft: 6,
  },
  orderDateContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  orderDate: {
    fontSize: 13,
    color: "#64748b",
    marginLeft: 4,
  },
  orderHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  itemsPreview: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  previewItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f8fafc",
  },
  previewImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: "#f1f5f9",
  },
  previewInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  previewBrand: {
    fontSize: 12,
    color: "#64748b",
    marginBottom: 2,
  },
  previewName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1e293b",
    marginBottom: 4,
  },
  previewDetails: {
    fontSize: 12,
    color: "#94a3b8",
  },
  previewPrice: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e293b",
  },
  moreItems: {
    paddingTop: 12,
    alignItems: "center",
  },
  moreItemsText: {
    fontSize: 13,
    color: "#64748b",
  },
  orderSummary: {
    padding: 16,
    backgroundColor: "#f8fafc",
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: "#64748b",
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: "500",
    color: "#1e293b",
  },
  discountText: {
    color: "#10b981",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1e293b",
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1e293b",
  },
  expandedDetails: {
    padding: 16,
    backgroundColor: "#f8fafc",
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  detailCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  detailHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  detailTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1e293b",
    marginLeft: 8,
  },
  detailText: {
    fontSize: 14,
    color: "#475569",
    lineHeight: 20,
  },
  trackingCard: {
    backgroundColor: "#f8fafc",
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  trackingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  trackingLabel: {
    fontSize: 13,
    color: "#64748b",
  },
  trackingValue: {
    fontSize: 13,
    fontWeight: "500",
    color: "#1e293b",
  },
  timeline: {
    marginTop: 16,
  },
  timelineTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1e293b",
    marginBottom: 16,
  },
  timelineItem: {
    flexDirection: "row",
    marginBottom: 20,
  },
  timelineDotContainer: {
    width: 24,
    alignItems: "center",
    position: "relative",
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#cbd5e1",
    zIndex: 1,
  },
  timelineDotActive: {
    backgroundColor: "#3b82f6",
    width: 12,
    height: 12,
  },
  timelineLine: {
    position: "absolute",
    left: 4.5,
    top: 10,
    width: 2,
    height: "100%",
    backgroundColor: "#e2e8f0",
  },
  timelineContent: {
    flex: 1,
    marginLeft: 12,
  },
  timelineStatus: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1e293b",
    marginBottom: 2,
  },
  timelineLocation: {
    fontSize: 13,
    color: "#64748b",
    marginBottom: 2,
  },
  timelineTime: {
    fontSize: 12,
    color: "#94a3b8",
  },
  actionButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: "#ff3f6c",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: "#fff",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  secondaryButtonText: {
    color: "#64748b",
    fontSize: 14,
    fontWeight: "600",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
    paddingTop: 60,
  },
  emptyIllustration: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 8,
    textAlign: "center",
  },
  emptyDescription: {
    fontSize: 15,
    color: "#64748b",
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 22,
  },
  browseButton: {
    backgroundColor: "#ff3f6c",
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 8,
  },
  browseButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  footerSpace: {
    height: 20,
  },
});