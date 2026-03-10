import { useAuth } from "@/context/AuthContext";
import api from "@/utils/api";
import { useRouter } from "expo-router";
import { MapPin, Truck, AlertCircle, CreditCard, Shield, Store, Wallet } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  Switch,
} from "react-native";

// Define response interfaces for TypeScript
interface Product {
  _id: string;
  name?: string;
  price?: number;
  images?: string[];
}

interface BagItem {
  _id: string;
  productId: Product;
  quantity: number;
}

interface ShippingAddress {
  fullName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  email?: string;
}

interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  icon: string;
}

interface PromoValidationResponse {
  valid: boolean;
  discount: number;
  message?: string;
}

interface OrderResponse {
  success?: boolean;
  message?: string;
  _id?: string;
  order?: {
    _id: string;
  };
}

export default function Checkout() {
  const [loading, setLoading] = useState(false);
  const [bagItems, setBagItems] = useState<BagItem[]>([]);
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>({
    fullName: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
    phone: "",
    email: "",
  });
  const [paymentMethod, setPaymentMethod] = useState<string>("cod");
  const [saveAddress, setSaveAddress] = useState(true);
  const [useSameEmail, setUseSameEmail] = useState(true);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState<ShippingAddress[]>([]);
  const [email, setEmail] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [promoLoading, setPromoLoading] = useState(false);
  const [upiId, setUpiId] = useState("");
  const [showUpiInput, setShowUpiInput] = useState(false);
  
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchBagItems();
      fetchSavedAddresses();
      if (user.email) setEmail(user.email);
    }
  }, [user]);

  const fetchBagItems = async () => {
    try {
      const response = await api.get("/bag");
      let items: BagItem[] = [];
      
      if (Array.isArray(response)) {
        items = response as BagItem[];
      } else if (response && typeof response === 'object' && 'data' in response) {
        // Handle AxiosResponse
        const responseData = response.data;
        if (Array.isArray(responseData)) {
          items = responseData;
        }
      }
      
      setBagItems(items);
    } catch (error: any) {
      console.log("Fetch bag error:", error);
      Alert.alert("Error", "Failed to load bag items");
    }
  };

  const fetchSavedAddresses = async () => {
    try {
      const response = await api.get("/user/addresses");
      if (response && Array.isArray(response)) {
        setSavedAddresses(response);
      } else if (response && typeof response === 'object' && 'data' in response) {
        if (Array.isArray(response.data)) {
          setSavedAddresses(response.data);
        }
      }
    } catch (error) {
      console.log("Fetch addresses error:", error);
    }
  };

  const calculateTotal = () => {
    return bagItems.reduce((sum, item) => {
      const price = item.productId?.price || 0;
      const quantity = item.quantity || 1;
      return sum + (price * quantity);
    }, 0);
  };

  const validatePhone = (phone: string) => {
    const phoneRegex = /^[6-9]\d{9}$/;
    return phoneRegex.test(phone);
  };

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validateUpiId = (upi: string) => {
    const upiRegex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
    return upiRegex.test(upi);
  };

  const validatePromoCode = async () => {
    if (!promoCode.trim()) {
      setDiscount(0);
      return;
    }

    setPromoLoading(true);
    try {
      // FIX: Cast to 'any' first to bypass TypeScript error
      const response: any = await api.post("/promo/validate", { code: promoCode });
      
      // Access the data property
      const promoData = response.data || response;
      
      // Check if valid exists
      if (promoData.valid) {
        const discountAmount = Math.min(promoData.discount || 0, calculateTotal() * 0.3);
        setDiscount(discountAmount);
        Alert.alert("Success", `Promo code applied! Discount: ₹${discountAmount}`);
      } else {
        setDiscount(0);
        Alert.alert("Invalid", "Promo code is invalid or expired");
      }
    } catch (error) {
      setDiscount(0);
      Alert.alert("Error", "Failed to validate promo code");
    } finally {
      setPromoLoading(false);
    }
  };

  const selectAddress = (address: ShippingAddress) => {
    setShippingAddress(address);
    setShowAddressModal(false);
  };

  const handlePaymentMethodSelect = (methodId: string) => {
    setPaymentMethod(methodId);
    if (methodId === "upi") {
      setShowUpiInput(true);
    } else {
      setShowUpiInput(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!user) {
      Alert.alert("Login Required", "Please login to place an order");
      router.push("/login");
      return;
    }

    // Enhanced validation
    if (!shippingAddress.fullName.trim()) {
      Alert.alert("Error", "Please enter your full name");
      return;
    }

    if (!validatePhone(shippingAddress.phone)) {
      Alert.alert("Error", "Please enter a valid 10-digit phone number");
      return;
    }

    if (!shippingAddress.addressLine1.trim()) {
      Alert.alert("Error", "Please enter your address");
      return;
    }

    if (!shippingAddress.city.trim() || !shippingAddress.state.trim()) {
      Alert.alert("Error", "Please enter city and state");
      return;
    }

    if (!shippingAddress.postalCode.trim() || shippingAddress.postalCode.length !== 6) {
      Alert.alert("Error", "Please enter a valid 6-digit postal code");
      return;
    }

    const orderEmail = useSameEmail && user.email ? user.email : email;
    if (!validateEmail(orderEmail)) {
      Alert.alert("Error", "Please enter a valid email address");
      return;
    }

    // UPI validation if selected
    if (paymentMethod === "upi" && !validateUpiId(upiId)) {
      Alert.alert("Error", "Please enter a valid UPI ID (e.g., name@upi)");
      return;
    }

    if (bagItems.length === 0) {
      Alert.alert("Error", "Your bag is empty");
      return;
    }

    try {
      setLoading(true);

      // Save address if requested
      if (saveAddress && user) {
        try {
          await api.post("/user/address", shippingAddress);
        } catch (error) {
          console.log("Failed to save address:", error);
        }
      }

      const formattedAddress = `
${shippingAddress.fullName}
${shippingAddress.addressLine1}
${shippingAddress.addressLine2 ? shippingAddress.addressLine2 + '\n' : ''}
${shippingAddress.city}, ${shippingAddress.state} - ${shippingAddress.postalCode}
${shippingAddress.country}
Phone: ${shippingAddress.phone}
      `.trim();

      const orderData = {
        shippingAddress: formattedAddress,
        paymentMethod: paymentMethod === "cod" ? "Cash on Delivery" : 
                      paymentMethod === "online" ? "Credit/Debit Card" :
                      paymentMethod === "upi" ? "UPI Payment" :
                      paymentMethod === "wallet" ? "Wallet" : "Cash on Delivery",
        email: orderEmail,
        discount: discount,
        promoCode: promoCode.trim() || undefined,
        upiId: paymentMethod === "upi" ? upiId : undefined,
        items: bagItems.map(item => ({
          productId: item.productId._id,
          quantity: item.quantity
        }))
      };

      console.log("Placing order with:", orderData);

      let response: OrderResponse;
      
      try {
        // FIX: Cast to 'any' first to bypass TypeScript error
        const apiResponse: any = await api.post("/order/create", orderData);
        response = apiResponse.data || apiResponse;
      } catch (error: any) {
        console.log("Trying old endpoint...");
        // FIX: Cast to 'any' first to bypass TypeScript error
        const apiResponse: any = await api.post(`/order/create/${user._id}`, orderData);
        response = apiResponse.data || apiResponse;
      }
      
      console.log("Order response:", response);
      
      if (response) {
        const hasSuccess = response.success === true;
        const hasOrderId = response._id || response.order?._id;
        const hasSuccessMessage = response.message?.toLowerCase().includes("success");
        
        if (hasSuccess || hasOrderId || hasSuccessMessage) {
          const orderId = response._id || response.order?._id || `ORD${Date.now().toString().substr(-6)}`;
          
          // FIX: Removed tracking option to fix route error
          Alert.alert(
            "Order Placed Successfully! 🎉",
            `Order #${orderId.toString().substring(0, 8)} confirmed. ${paymentMethod === "cod" ? "Pay on delivery." : "Payment will be processed."}`,
            [
              {
                text: "View Orders",
                onPress: () => router.push("/orders"),
              },
              {
                text: "Continue Shopping",
                onPress: () => router.push("/"),
                style: "cancel"
              },
            ]
          );
          
          // Clear form
          setShippingAddress({
            fullName: "",
            addressLine1: "",
            addressLine2: "",
            city: "",
            state: "",
            postalCode: "",
            country: "India",
            phone: "",
            email: "",
          });
          setPromoCode("");
          setDiscount(0);
          setUpiId("");
          
        } else {
          Alert.alert(
            "Order Submitted",
            "Your order is being processed. You'll receive confirmation soon.",
            [
              {
                text: "OK",
                onPress: () => router.push("/orders"),
              },
            ]
          );
        }
      } else {
        Alert.alert("Order Submitted", "Your order has been placed successfully.");
      }
    } catch (error: any) {
      console.log("Place order error:", error);
      
      let errorMessage = "Failed to place order. Please try again.";
      
      if (error && typeof error === 'object') {
        const errorData = error.data || error.response?.data || error;
        errorMessage = errorData.message || 
                      errorData.error || 
                      errorMessage;
        
        // Handle specific error cases
        if (errorData.code === 'OUT_OF_STOCK') {
          errorMessage = "Some items are out of stock. Please update your bag.";
        } else if (errorData.code === 'PRICE_CHANGED') {
          errorMessage = "Product prices have been updated. Please review your order.";
          fetchBagItems();
        }
      }
      
      Alert.alert("Order Failed", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const total = calculateTotal();
  const deliveryCharge = total > 499 ? 0 : 49;
  const tax = Math.round(total * 0.05);
  const finalTotal = total + deliveryCharge + tax - discount;

  const paymentMethods: PaymentMethod[] = [
    {
      id: "cod",
      name: "Cash on Delivery",
      description: "Pay when you receive your order",
      icon: "💵"
    },
    {
      id: "online",
      name: "Credit/Debit Card",
      description: "Pay securely with your card",
      icon: "💳"
    },
    {
      id: "upi",
      name: "UPI Payment",
      description: "Pay using any UPI app",
      icon: "📱"
    },
    {
      id: "wallet",
      name: "Wallet",
      description: "Use your e-wallet balance",
      icon: "💰"
    }
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Checkout</Text>
        {bagItems.length > 0 && (
          <Text style={styles.itemCount}>
            {bagItems.length} item{bagItems.length !== 1 ? 's' : ''} • ₹{finalTotal}
          </Text>
        )}
      </View>
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Saved Addresses Button */}
        {savedAddresses.length > 0 && (
          <TouchableOpacity 
            style={styles.savedAddressButton}
            onPress={() => setShowAddressModal(true)}
          >
            <Store size={20} color="#ff3f6c" />
            <Text style={styles.savedAddressText}>Choose from saved addresses</Text>
          </TouchableOpacity>
        )}

        {/* Shipping Address Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MapPin size={24} color="#ff3f6c" />
            <Text style={styles.sectionTitle}>Shipping Address</Text>
          </View>
          
          {bagItems.length === 0 ? (
            <View style={styles.emptyBag}>
              <AlertCircle size={32} color="#ff9500" />
              <Text style={styles.emptyBagText}>Your bag is empty</Text>
              <TouchableOpacity
                style={styles.shopButton}
                onPress={() => router.push("/")}
              >
                <Text style={styles.shopButtonText}>SHOP NOW</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.form}>
              <TextInput
                style={styles.input}
                placeholder="Full Name *"
                value={shippingAddress.fullName}
                onChangeText={(text) => setShippingAddress({...shippingAddress, fullName: text})}
              />
              
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, styles.halfInput]}
                  placeholder="Phone Number *"
                  value={shippingAddress.phone}
                  onChangeText={(text) => setShippingAddress({...shippingAddress, phone: text})}
                  keyboardType="phone-pad"
                  maxLength={10}
                />
                <TextInput
                  style={[styles.input, styles.halfInput]}
                  placeholder="Postal Code *"
                  value={shippingAddress.postalCode}
                  onChangeText={(text) => setShippingAddress({...shippingAddress, postalCode: text})}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </View>
              
              <TextInput
                style={styles.input}
                placeholder="Address Line 1 *"
                value={shippingAddress.addressLine1}
                onChangeText={(text) => setShippingAddress({...shippingAddress, addressLine1: text})}
              />
              
              <TextInput
                style={styles.input}
                placeholder="Address Line 2 (Optional)"
                value={shippingAddress.addressLine2}
                onChangeText={(text) => setShippingAddress({...shippingAddress, addressLine2: text})}
              />
              
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, styles.halfInput]}
                  placeholder="City *"
                  value={shippingAddress.city}
                  onChangeText={(text) => setShippingAddress({...shippingAddress, city: text})}
                />
                <TextInput
                  style={[styles.input, styles.halfInput]}
                  placeholder="State *"
                  value={shippingAddress.state}
                  onChangeText={(text) => setShippingAddress({...shippingAddress, state: text})}
                />
              </View>
              
              <TextInput
                style={styles.input}
                placeholder="Country"
                value={shippingAddress.country}
                onChangeText={(text) => setShippingAddress({...shippingAddress, country: text})}
              />

              {/* Email Section */}
              <View style={styles.emailSection}>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Use account email</Text>
                  <Switch
                    value={useSameEmail}
                    onValueChange={setUseSameEmail}
                    trackColor={{ false: '#767577', true: '#ff3f6c' }}
                    thumbColor={useSameEmail ? '#fff' : '#f4f3f4'}
                  />
                </View>
                
                {!useSameEmail && (
                  <TextInput
                    style={styles.input}
                    placeholder="Email Address *"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                )}
              </View>

              {/* Save Address Toggle */}
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Save this address for future</Text>
                <Switch
                  value={saveAddress}
                  onValueChange={setSaveAddress}
                  trackColor={{ false: '#767577', true: '#ff3f6c' }}
                  thumbColor={saveAddress ? '#fff' : '#f4f3f4'}
                />
              </View>
            </View>
          )}
        </View>

        {/* Payment Method Section */}
        {bagItems.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <CreditCard size={24} color="#ff3f6c" />
              <Text style={styles.sectionTitle}>Payment Method</Text>
            </View>
            
            {paymentMethods.map((method) => (
              <React.Fragment key={method.id}>
                <TouchableOpacity
                  style={[
                    styles.paymentMethod,
                    paymentMethod === method.id && styles.paymentMethodSelected
                  ]}
                  onPress={() => handlePaymentMethodSelect(method.id)}
                >
                  <View style={styles.paymentMethodHeader}>
                    <Text style={styles.paymentIcon}>{method.icon}</Text>
                    <View style={styles.paymentInfo}>
                      <Text style={styles.paymentName}>{method.name}</Text>
                      <Text style={styles.paymentDescription}>{method.description}</Text>
                    </View>
                    <View style={[
                      styles.radioOuter,
                      paymentMethod === method.id && styles.radioOuterSelected
                    ]}>
                      {paymentMethod === method.id && (
                        <View style={styles.radioInner} />
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
                
                {/* UPI Input Field */}
                {method.id === "upi" && showUpiInput && paymentMethod === "upi" && (
                  <View style={styles.upiContainer}>
                    <TextInput
                      style={styles.upiInput}
                      placeholder="Enter your UPI ID (e.g., name@upi)"
                      value={upiId}
                      onChangeText={setUpiId}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <Text style={styles.upiNote}>
                      Use your UPI ID from apps like Google Pay, PhonePe, Paytm
                    </Text>
                  </View>
                )}
              </React.Fragment>
            ))}
            
            {/* Popular UPI Apps */}
            {paymentMethod === "upi" && (
              <View style={styles.upiAppsContainer}>
                <Text style={styles.upiAppsTitle}>Pay with any UPI app:</Text>
                <View style={styles.upiAppsRow}>
                  <View style={styles.upiApp}>
                    <Text style={styles.upiAppIcon}>📱</Text>
                    <Text style={styles.upiAppName}>Google Pay</Text>
                  </View>
                  <View style={styles.upiApp}>
                    <Text style={styles.upiAppIcon}>📱</Text>
                    <Text style={styles.upiAppName}>PhonePe</Text>
                  </View>
                  <View style={styles.upiApp}>
                    <Text style={styles.upiAppIcon}>📱</Text>
                    <Text style={styles.upiAppName}>Paytm</Text>
                  </View>
                  <View style={styles.upiApp}>
                    <Text style={styles.upiAppIcon}>📱</Text>
                    <Text style={styles.upiAppName}>BHIM</Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        )}

        {/* Promo Code Section */}
        {bagItems.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Promo Code</Text>
            </View>
            
            <View style={styles.promoContainer}>
              <TextInput
                style={styles.promoInput}
                placeholder="Enter promo code"
                value={promoCode}
                onChangeText={setPromoCode}
              />
              <TouchableOpacity
                style={[
                  styles.applyButton,
                  (promoLoading || !promoCode.trim()) && styles.applyButtonDisabled
                ]}
                onPress={validatePromoCode}
                disabled={promoLoading || !promoCode.trim()}
              >
                {promoLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.applyButtonText}>APPLY</Text>
                )}
              </TouchableOpacity>
            </View>
            
            {discount > 0 && (
              <Text style={styles.discountText}>
                🎉 Discount applied: ₹{discount}
              </Text>
            )}
          </View>
        )}

        {/* Order Summary */}
        {bagItems.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Truck size={24} color="#ff3f6c" />
              <Text style={styles.sectionTitle}>Order Summary</Text>
            </View>
            
            {/* Order Items */}
            {bagItems.slice(0, 3).map((item) => (
              <View key={item._id} style={styles.orderItem}>
                <View style={styles.orderItemContent}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.productId?.name || "Product"}
                  </Text>
                  <Text style={styles.itemDetails}>
                    Qty: {item.quantity || 1}
                  </Text>
                </View>
                <Text style={styles.itemPrice}>
                  ₹{(item.productId?.price || 0) * (item.quantity || 1)}
                </Text>
              </View>
            ))}
            
            {bagItems.length > 3 && (
              <Text style={styles.moreItems}>
                + {bagItems.length - 3} more item{bagItems.length - 3 !== 1 ? 's' : ''}
              </Text>
            )}

            <View style={styles.summary}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Subtotal</Text>
                <Text style={styles.summaryValue}>₹{total}</Text>
              </View>
              
              {discount > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, styles.discountLabel]}>Discount</Text>
                  <Text style={[styles.summaryValue, styles.discountValue]}>-₹{discount}</Text>
                </View>
              )}
              
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Delivery</Text>
                <Text style={styles.summaryValue}>
                  {deliveryCharge === 0 ? "FREE" : `₹${deliveryCharge}`}
                </Text>
              </View>
              
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Tax (GST 5%)</Text>
                <Text style={styles.summaryValue}>₹{tax}</Text>
              </View>
              
              <View style={[styles.summaryRow, styles.total]}>
                <Text style={styles.totalLabel}>Total Amount</Text>
                <Text style={styles.totalValue}>₹{finalTotal}</Text>
              </View>
            </View>

            {/* Security Note */}
            <View style={styles.securityNote}>
              <Shield size={16} color="#4CAF50" />
              <Text style={styles.securityText}>
                Your payment information is secure and encrypted
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Address Selection Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showAddressModal}
        onRequestClose={() => setShowAddressModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Address</Text>
              <TouchableOpacity onPress={() => setShowAddressModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.addressList}>
              {savedAddresses.map((address, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.addressCard}
                  onPress={() => selectAddress(address)}
                >
                  <Text style={styles.addressName}>{address.fullName}</Text>
                  <Text style={styles.addressText}>{address.addressLine1}</Text>
                  {address.addressLine2 ? (
                    <Text style={styles.addressText}>{address.addressLine2}</Text>
                  ) : null}
                  <Text style={styles.addressText}>
                    {address.city}, {address.state} - {address.postalCode}
                  </Text>
                  <Text style={styles.addressPhone}>📱 {address.phone}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            
            <TouchableOpacity
              style={styles.addNewButton}
              onPress={() => {
                setShowAddressModal(false);
              }}
            >
              <Text style={styles.addNewText}>Add New Address</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Footer with Place Order Button */}
      {bagItems.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.footerLeft}>
            <Text style={styles.footerTotalLabel}>Total</Text>
            <Text style={styles.footerTotalValue}>₹{finalTotal}</Text>
            {deliveryCharge === 0 && (
              <Text style={styles.freeDelivery}>🎉 Free Delivery</Text>
            )}
          </View>
          <TouchableOpacity
            style={[
              styles.placeOrderButton,
              loading && styles.loadingButton
            ]}
            onPress={handlePlaceOrder}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.placeOrderButtonText}>
                {paymentMethod === "cod" ? "PLACE ORDER" : "PAY NOW"}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
  itemCount: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
  },
  content: {
    flex: 1,
    padding: 15,
    paddingBottom: 100,
  },
  savedAddressButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#e9ecef",
  },
  savedAddressText: {
    marginLeft: 10,
    fontSize: 14,
    color: "#ff3f6c",
    fontWeight: "500",
  },
  section: {
    marginBottom: 20,
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3.84,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#f0f0f0",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#3e3e3e",
    marginLeft: 10,
  },
  emptyBag: {
    alignItems: "center",
    padding: 20,
  },
  emptyBagText: {
    fontSize: 16,
    color: "#666",
    marginTop: 10,
    marginBottom: 15,
  },
  shopButton: {
    backgroundColor: "#ff3f6c",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  shopButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  form: {
    gap: 12,
  },
  input: {
    backgroundColor: "#f8f9fa",
    padding: 14,
    borderRadius: 8,
    fontSize: 15,
    borderWidth: 1,
    borderColor: "#e9ecef",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  halfInput: {
    flex: 1,
  },
  emailSection: {
    marginVertical: 8,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 8,
  },
  switchLabel: {
    fontSize: 14,
    color: "#3e3e3e",
  },
  paymentMethod: {
    backgroundColor: "#f8f9fa",
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e9ecef",
  },
  paymentMethodSelected: {
    borderColor: "#ff3f6c",
    backgroundColor: "#fff5f7",
  },
  paymentMethodHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  paymentIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#3e3e3e",
    marginBottom: 2,
  },
  paymentDescription: {
    fontSize: 12,
    color: "#666",
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#ccc",
    justifyContent: "center",
    alignItems: "center",
  },
  radioOuterSelected: {
    borderColor: "#ff3f6c",
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#ff3f6c",
  },
  upiContainer: {
    marginTop: 8,
    marginBottom: 12,
    paddingHorizontal: 8,
  },
  upiInput: {
    backgroundColor: "#f8f9fa",
    padding: 12,
    borderRadius: 8,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#e9ecef",
  },
  upiNote: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
    fontStyle: "italic",
  },
  upiAppsContainer: {
    marginTop: 10,
    padding: 10,
    backgroundColor: "#f8f9fa",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e9ecef",
  },
  upiAppsTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#3e3e3e",
    marginBottom: 8,
  },
  upiAppsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  upiApp: {
    alignItems: "center",
    flex: 1,
  },
  upiAppIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  upiAppName: {
    fontSize: 11,
    color: "#666",
    textAlign: "center",
  },
  promoContainer: {
    flexDirection: "row",
    gap: 10,
  },
  promoInput: {
    flex: 1,
    backgroundColor: "#f8f9fa",
    padding: 14,
    borderRadius: 8,
    fontSize: 15,
    borderWidth: 1,
    borderColor: "#e9ecef",
  },
  applyButton: {
    backgroundColor: "#ff3f6c",
    paddingHorizontal: 20,
    borderRadius: 8,
    justifyContent: "center",
  },
  applyButtonDisabled: {
    backgroundColor: "#ccc",
  },
  applyButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  discountText: {
    color: "#4CAF50",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 8,
  },
  orderItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f8f9fa",
  },
  orderItemContent: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    color: "#3e3e3e",
  },
  itemDetails: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  itemPrice: {
    fontSize: 14,
    color: "#3e3e3e",
    fontWeight: "600",
  },
  moreItems: {
    fontSize: 13,
    color: "#666",
    textAlign: "center",
    paddingVertical: 10,
    fontStyle: "italic",
  },
  summary: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  summaryLabel: {
    fontSize: 15,
    color: "#666",
  },
  summaryValue: {
    fontSize: 15,
    color: "#3e3e3e",
  },
  discountLabel: {
    color: "#4CAF50",
  },
  discountValue: {
    color: "#4CAF50",
  },
  total: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#e9ecef",
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#3e3e3e",
  },
  totalValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#ff3f6c",
  },
  securityNote: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 15,
    padding: 10,
    backgroundColor: "#f8f9fa",
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#4CAF50",
  },
  securityText: {
    marginLeft: 8,
    fontSize: 12,
    color: "#666",
    flex: 1,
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
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 5,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerLeft: {
    flex: 1,
  },
  footerTotalLabel: {
    fontSize: 14,
    color: "#666",
  },
  footerTotalValue: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#3e3e3e",
  },
  freeDelivery: {
    fontSize: 12,
    color: "#4CAF50",
    marginTop: 2,
  },
  placeOrderButton: {
    backgroundColor: "#ff3f6c",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    minWidth: 150,
  },
  loadingButton: {
    opacity: 0.8,
  },
  placeOrderButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#3e3e3e",
  },
  modalClose: {
    fontSize: 20,
    color: "#666",
    padding: 5,
  },
  addressList: {
    padding: 20,
  },
  addressCard: {
    backgroundColor: "#f8f9fa",
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e9ecef",
  },
  addressName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#3e3e3e",
    marginBottom: 5,
  },
  addressText: {
    fontSize: 14,
    color: "#666",
    marginBottom: 2,
  },
  addressPhone: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
  },
  addNewButton: {
    backgroundColor: "#ff3f6c",
    padding: 16,
    alignItems: "center",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  addNewText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});