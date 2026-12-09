import React, { useEffect, useState } from 'react';
import { useShop } from "../src/context/ShopContext";
import { registerPushToken } from "../src/services/pushNotificationService";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { COLORS } from '../constants/colors';
import { productService } from '../services/productService';
import { getImageUrl } from '../constants/api';

const PRIMARY = COLORS?.primary || '#2563EB';

export default function HomeScreen({ navigation }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [sortBy, setSortBy] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { wishlist, addToWishlist, removeFromWishlist, loadWishlist } = useShop();

  const loadDashboard = async (showSpinner = false) => {
    try {
      if (showSpinner) setLoading(true);
      const [prodData, catData] = await Promise.all([
        productService.getAllProducts({ sort: sortBy }),
        productService.getCategories(),
      ]);
      setProducts(prodData);
      setCategories(catData);
    } catch (err) {
      console.log('Error loading:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard(true);
    loadWishlist();
    registerPushToken("customer");
    const unsubscribe = navigation.addListener('focus', () => {
      loadDashboard(false);
      loadWishlist();
    });
    return unsubscribe;
  }, [navigation, sortBy]);

  const isWishlisted = (productId) =>
    wishlist.some((w) => (w.productId || w.id) === productId);

  const toggleWishlist = async (product) => {
    const pid = product.productId || product.id;
    if (isWishlisted(pid)) {
      await removeFromWishlist(pid);
    } else {
      await addToWishlist(product);
    }
  };

  const getStockBadge = (qty) => {
    const n = Number(qty ?? 0);
    if (n <= 0) return { label: 'Out of Stock', bg: '#FEE2E2', color: '#DC2626' };
    return { label: 'In Stock', bg: '#DCFCE7', color: '#16A34A' };
  };

  const renderProductCard = (item, horizontal = false) => {
    const imgUri = getImageUrl(item.image1);
    const stock = getStockBadge(item.stockQty);
    const displayMrp = item.mrp ?? item.price ?? 0;
    const liked = isWishlisted(item.id);

    return (
      <TouchableOpacity
        key={item.id}
        style={[styles.card, horizontal && styles.horizontalCard]}
        onPress={() =>
          navigation.navigate('ProductDetail', { productId: item.id, product: item })
        }
      >
        <View style={styles.imageBox}>
          {imgUri ? (
            <Image source={{ uri: imgUri }} style={styles.cardImage} />
          ) : (
            <View style={styles.placeholderImg}>
              <Text style={{ fontSize: 34 }}>📱</Text>
            </View>
          )}
          <View style={[styles.stockPill, { backgroundColor: stock.bg }]}>
            <Text style={[styles.stockPillText, { color: stock.color }]}>
              {stock.label}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.heartBtn}
            onPress={() => toggleWishlist(item)}
          >
            <Text style={{ fontSize: 16 }}>{liked ? '❤️' : '🤍'}</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.brandText} numberOfLines={1}>
            {item.brand || item.category}
          </Text>
          <Text style={styles.productTitle} numberOfLines={2}>
            {item.name}
          </Text>
          <View style={styles.priceRow}>
            <Text style={styles.mrpText}>MRP: ₹{displayMrp}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* TOP BAR: ALL ICONS */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.navigate('Home')}
        >
          <Text style={styles.iconText}>🏠</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.searchBarBtn}
          onPress={() => navigation.navigate('Search')}
        >
          <Text style={styles.searchPlaceholder}>🔍 Search products...</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.navigate('WishlistScreen')}
        >
          <Text style={styles.iconText}>❤️</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.navigate('Cart')}
        >
          <Text style={styles.iconText}>🛒</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.navigate('Orders')}
        >
          <Text style={styles.iconText}>📦</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.navigate('Chat')}
        >
          <Text style={styles.iconText}>💬</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.navigate('ProfileScreen')}
        >
          <Text style={styles.iconText}>👤</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={PRIMARY} />
          <Text style={{ marginTop: 10, color: '#6B7280' }}>Loading...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: 32 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadDashboard(false);
              }}
            />
          }
        >
          {/* CATEGORIES */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>📂 Shop by Category</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Products', { category: 'All' })}
              >
                <Text style={[styles.seeAll, { color: PRIMARY }]}>View All →</Text>
              </TouchableOpacity>
            </View>

            {categories.length === 0 ? (
              <Text style={styles.emptyHint}>No categories yet.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={styles.categoryCard}
                    onPress={() => navigation.navigate('Products', { category: cat.name })}
                  >
                    <Text style={{ fontSize: 26 }}>{cat.icon || '📱'}</Text>
                    <Text style={styles.categoryName}>{cat.name}</Text>
                    <Text style={styles.categoryCount}>{cat.productCount || 0} items</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          {/* ALL PRODUCTS */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                🛍️ All Accessories ({products.length})
              </Text>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {[
                { key: 'newest', label: 'Newest' },
                { key: 'price-low', label: 'MRP: Low → High' },
                { key: 'price-high', label: 'MRP: High → Low' },
              ].map((s) => (
                <TouchableOpacity
                  key={s.key}
                  style={[styles.sortPill, sortBy === s.key && styles.sortPillActive]}
                  onPress={() => setSortBy(s.key)}
                >
                  <Text style={[styles.sortPillText, sortBy === s.key && styles.sortPillTextActive]}>
                    {s.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {products.length === 0 ? (
              <View style={styles.emptyStoreBox}>
                <Text style={{ fontSize: 38 }}>📦</Text>
                <Text style={styles.emptyStoreTitle}>No products</Text>
              </View>
            ) : (
              <View style={styles.grid}>
                {products.map((item) => renderProductCard(item, false))}
              </View>
            )}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  topBar: {
    flexDirection: 'row',
    padding: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    gap: 2,
    borderBottomWidth: 1,
    borderColor: '#E5E7EB',
    flexWrap: 'wrap',
  },
  iconBtn: {
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { fontSize: 20 },
  searchBarBtn: {
    flex: 1,
    minWidth: 100,
    backgroundColor: '#F3F4F6',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchPlaceholder: { color: '#6B7280', fontSize: 13 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  section: { marginTop: 16, paddingHorizontal: 14 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 17, fontWeight: 'bold', color: '#111827' },
  seeAll: { fontSize: 13, fontWeight: 'bold' },
  emptyHint: { color: '#6B7280', fontSize: 13, fontStyle: 'italic' },
  categoryCard: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginRight: 10,
    alignItems: 'center',
    minWidth: 96,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  categoryName: { fontWeight: 'bold', fontSize: 13, color: '#1F2937', marginTop: 6 },
  categoryCount: { fontSize: 11, color: '#6B7280', marginTop: 2 },
  sortPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
    marginRight: 8,
  },
  sortPillActive: { backgroundColor: '#111827' },
  sortPillText: { fontSize: 12, color: '#374151', fontWeight: '600' },
  sortPillTextActive: { color: '#FFFFFF' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  horizontalCard: { width: 175, marginRight: 12 },
  imageBox: { width: '100%', height: 145, backgroundColor: '#F9FAFB' },
  cardImage: { width: '100%', height: '100%', resizeMode: 'contain', backgroundColor: '#F9FAFB' },
  placeholderImg: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  stockPill: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  stockPillText: { fontSize: 10, fontWeight: 'bold' },
  heartBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 16,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardBody: { padding: 10 },
  brandText: { fontSize: 11, color: '#6B7280', fontWeight: '600', textTransform: 'uppercase' },
  productTitle: { fontSize: 14, fontWeight: 'bold', color: '#111827', marginTop: 2 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  mrpText: { fontSize: 15, fontWeight: 'bold', color: '#111827' },
  emptyStoreBox: { backgroundColor: '#FFFFFF', padding: 30, borderRadius: 12, alignItems: 'center', marginTop: 6 },
  emptyStoreTitle: { fontSize: 16, fontWeight: 'bold', color: '#111827', marginTop: 8 },
});