import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAds } from '../context/AdsContext';
import { useAuth } from '../context/auth-context';
import { useTheme } from '../context/ThemeContext';
import { CATEGORIES } from '../data/ads';

export default function AdsListScreen({ navigation }) {
  const { ads, loading, fetchError, feedback, seedInitialAds } = useAds();
  const { user, profile, logout } = useAuth();
  const { currency, toggleCurrency, formatPrice, colors } = useTheme();

  const [selectedCategory, setSelectedCategory] = useState('Visi');
  const [viewMode, setViewMode] = useState('ALL'); // 'ALL' | 'MINE'
  const [seeding, setSeeding] = useState(false);

  const bannerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!user && viewMode === 'MINE') {
      setViewMode('ALL');
    }
  }, [user, viewMode]);

  useEffect(() => {
    if (!feedback) return;
    bannerAnim.setValue(0);
    Animated.sequence([
      Animated.timing(bannerAnim, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.delay(2000),
      Animated.timing(bannerAnim, { toValue: 0, duration: 280, useNativeDriver: true }),
    ]).start();
  }, [feedback, bannerAnim]);

  const byOwner =
    viewMode === 'MINE' && user
      ? ads.filter((ad) => ad.authorId === user.uid)
      : ads;

  const filteredAds =
    selectedCategory === 'Visi'
      ? byOwner
      : byOwner.filter((ad) => ad.category === selectedCategory);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedInitialAds();
    } catch (err) {
      Alert.alert('Klaida', err.message);
    } finally {
      setSeeding(false);
    }
  };

  const bannerTranslateY = bannerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-25, 0],
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Vartotojo būsena ir prisijungimas / atsijungimas */}
      <View style={[styles.authBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={{ color: colors.text, fontWeight: '600', flex: 1 }} numberOfLines={1}>
          {user ? `Sveiki, ${profile?.name || user.email}` : 'Svečias (neprisijungęs)'}
        </Text>
        {user ? (
          <TouchableOpacity
            style={[styles.smallBtn, { backgroundColor: colors.danger }]}
            onPress={logout}
          >
            <Text style={styles.smallBtnText}>Atsijungti</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.smallBtn, { backgroundColor: colors.primary }]}
            onPress={() => navigation.navigate('Auth')}
          >
            <Text style={styles.smallBtnText}>Prisijungti</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Valiuta ir kūrimo mygtukas (tik prisijungus) */}
      <View style={styles.topActions}>
        <TouchableOpacity
          style={[styles.currencyBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={toggleCurrency}
        >
          <Text style={{ color: colors.text, fontWeight: '600' }}>
            Valiuta: {currency === 'EUR' ? 'EUR (€)' : 'USD ($)'}
          </Text>
        </TouchableOpacity>

        {user && (
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={() => navigation.navigate('AdForm')}
          >
            <Text style={styles.addBtnText}>+ Naujas skelbimas</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Visi skelbimai / Mano skelbimai (tik prisijungus) */}
      {user && (
        <View style={styles.scopeRow}>
          <TouchableOpacity
            style={[
              styles.scopeBtn,
              { backgroundColor: viewMode === 'ALL' ? colors.primary : colors.chipBg },
            ]}
            onPress={() => setViewMode('ALL')}
          >
            <Text style={{ color: viewMode === 'ALL' ? '#FFF' : colors.text, fontWeight: '700' }}>
              Visi skelbimai
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.scopeBtn,
              { backgroundColor: viewMode === 'MINE' ? colors.primary : colors.chipBg },
            ]}
            onPress={() => setViewMode('MINE')}
          >
            <Text style={{ color: viewMode === 'MINE' ? '#FFF' : colors.text, fontWeight: '700' }}>
              Mano skelbimai
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {feedback && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toast,
            {
              backgroundColor: colors.success,
              opacity: bannerAnim,
              transform: [{ translateY: bannerTranslateY }],
            },
          ]}
        >
          <Text style={styles.toastText}>{feedback.text}</Text>
        </Animated.View>
      )}

      {/* Kategorijų filtras */}
      <View style={styles.filterRow}>
        {['Visi', ...CATEGORIES].map((category) => {
          const active = selectedCategory === category;
          return (
            <TouchableOpacity
              key={category}
              onPress={() => setSelectedCategory(category)}
              style={[
                styles.chip,
                { backgroundColor: active ? colors.primary : colors.chipBg },
              ]}
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : colors.text,
                  fontWeight: active ? '700' : '500',
                  fontSize: 13,
                }}
              >
                {category}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Krovimo, klaidos arba sąrašo būsena */}
      {loading ? (
        <View style={styles.emptyBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ color: colors.subtext, marginTop: 8 }}>Kraunami skelbimai...</Text>
        </View>
      ) : fetchError ? (
        <View style={styles.emptyBox}>
          <Text style={{ color: colors.danger, textAlign: 'center', fontWeight: '600' }}>
            {fetchError}
          </Text>
        </View>
      ) : filteredAds.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyText, { color: colors.subtext }]}>
            Šioje kategorijoje skelbimų nerasta.
          </Text>
          {ads.length === 0 && user && (
            <TouchableOpacity
              style={[styles.addBtn, { backgroundColor: colors.primary, marginTop: 14 }]}
              onPress={handleSeed}
              disabled={seeding}
            >
              <Text style={styles.addBtnText}>
                {seeding ? 'Įkeliama...' : 'Įkelti 9 pavyzdinius skelbimus į DB'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={filteredAds}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
              onPress={() => navigation.navigate('AdDetails', { adId: item.id })}
            >
              <Image
                source={{ uri: item.images?.[0] || item.image }}
                style={styles.thumbnail}
              />
              <View style={styles.cardBody}>
                <Text style={[styles.categoryTag, { color: colors.primary }]}>
                  {item.category}
                </Text>
                <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={[styles.price, { color: colors.text }]}>
                  {formatPrice(item.price)}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 10 },
  authBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
    gap: 8,
  },
  smallBtn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  smallBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  topActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  currencyBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  addBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10 },
  addBtnText: { color: '#FFFFFF', fontWeight: '700' },
  scopeRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  scopeBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  toast: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 10,
  },
  toastText: { color: '#FFFFFF', fontWeight: '700', textAlign: 'center' },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 20 },
  emptyBox: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  emptyText: { fontSize: 16, fontWeight: '500', textAlign: 'center' },
  card: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
  },
  thumbnail: { width: 110, height: 110, backgroundColor: '#CBD5E1' },
  cardBody: { flex: 1, padding: 12, justifyContent: 'space-between' },
  categoryTag: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 15, fontWeight: '600', marginVertical: 4 },
  price: { fontSize: 17, fontWeight: '800' },
});

/* 17 eil.: nuskaito currency, toggleCurrency ir formatPrice iš ThemeContext (Context API naudojimas 1-ame ekrane).

22–38 eil. (useEffect): paleidžia Animated.sequence animaciją (pranešimo išvažiavimas, 2 sek. pauzė ir išnykimas) kiekvieną kartą, kai pasikeičia feedback (pridėjus, atnaujinus ar ištrynus skelbimą).

40–43 eil. (filteredAds): filtruoja skelbimus pagal pasirinktą kategoriją arba grąžina visus, jei pasirinkta 'Visi'.

52–59 eil.: mygtukas, kuris paspaudus iškviečia toggleCurrency ir keičia valiutą visoje programėlėje.

68–81 eil. (Animated.View): animuota žalios juostos komponento dalis, kuri juda vertikaliai (translateY) ir keičia permatomumą (opacity).

83–105 eil.: sugeneruoja kategorijų filtravimo mygtukus (Visi + 3 kategorijos).

108–114 eil.: rodo pranešimą „Šioje kategorijoje skelbimų nerasta.“, jei po filtravimo nelieka nė vieno įrašo.

116–142 eil. (FlatList): efektyviai atvaizduoja skelbimų korteles su pavadinimu, kategorija, nuotrauka ir pagal kontekstą suformatuota kaina (formatPrice(item.price)). */