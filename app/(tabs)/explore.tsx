import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useColorScheme } from '@/hooks/use-color-scheme';

const API_URL = 'https://open.er-api.com/v6/latest/USD';

const CURRENCY_META: Record<string, { name: string; flag: string }> = {
  USD: { name: 'US Dollar', flag: '🇺🇸' },
  EUR: { name: 'Euro', flag: '🇪🇺' },
  GBP: { name: 'British Pound', flag: '🇬🇧' },
  JPY: { name: 'Japanese Yen', flag: '🇯🇵' },
  CAD: { name: 'Canadian Dollar', flag: '🇨🇦' },
  AUD: { name: 'Australian Dollar', flag: '🇦🇺' },
  CHF: { name: 'Swiss Franc', flag: '🇨🇭' },
  CNY: { name: 'Chinese Yuan', flag: '🇨🇳' },
  INR: { name: 'Indian Rupee', flag: '🇮🇳' },
  MXN: { name: 'Mexican Peso', flag: '🇲🇽' },
  BRL: { name: 'Brazilian Real', flag: '🇧🇷' },
  KRW: { name: 'South Korean Won', flag: '🇰🇷' },
  SGD: { name: 'Singapore Dollar', flag: '🇸🇬' },
  HKD: { name: 'Hong Kong Dollar', flag: '🇭🇰' },
  NOK: { name: 'Norwegian Krone', flag: '🇳🇴' },
  SEK: { name: 'Swedish Krona', flag: '🇸🇪' },
  DKK: { name: 'Danish Krone', flag: '🇩🇰' },
  NZD: { name: 'New Zealand Dollar', flag: '🇳🇿' },
  ZAR: { name: 'South African Rand', flag: '🇿🇦' },
  TRY: { name: 'Turkish Lira', flag: '🇹🇷' },
  SAR: { name: 'Saudi Riyal', flag: '🇸🇦' },
  AED: { name: 'UAE Dirham', flag: '🇦🇪' },
  THB: { name: 'Thai Baht', flag: '🇹🇭' },
  PLN: { name: 'Polish Złoty', flag: '🇵🇱' },
  IDR: { name: 'Indonesian Rupiah', flag: '🇮🇩' },
};

const FEATURED_CODES = Object.keys(CURRENCY_META);

interface RateItem {
  code: string;
  rate: number;
  name: string;
  flag: string;
}

function formatRate(value: number, code: string): string {
  if (!isFinite(value)) return '—';
  if (['JPY', 'KRW', 'IDR'].includes(code)) {
    return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  return value.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
}

export default function RatesScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? darkColors : lightColors;

  const [rates, setRates] = useState<RateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [baseCurrency, setBaseCurrency] = useState('USD');

  const fetchRates = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`https://open.er-api.com/v6/latest/${baseCurrency}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.result !== 'success') throw new Error('API error');

      const items: RateItem[] = FEATURED_CODES
        .filter((code) => code !== baseCurrency)
        .map((code) => ({
          code,
          rate: data.rates[code] ?? 0,
          name: CURRENCY_META[code]?.name ?? code,
          flag: CURRENCY_META[code]?.flag ?? '🌐',
        }))
        .sort((a, b) => a.code.localeCompare(b.code));

      setRates(items);
      setLastUpdated(data.time_last_update_utc ?? null);
    } catch (e: any) {
      setError(e.message ?? 'Failed to fetch rates');
    } finally {
      setLoading(false);
    }
  }, [baseCurrency]);

  useEffect(() => {
    fetchRates();
  }, [fetchRates]);

  const filteredRates = rates.filter(
    (r) =>
      r.code.toLowerCase().includes(search.toLowerCase()) ||
      r.name.toLowerCase().includes(search.toLowerCase())
  );

  const formattedDate = lastUpdated
    ? new Date(lastUpdated).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const baseMeta = CURRENCY_META[baseCurrency];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Exchange Rates</Text>
          {formattedDate && (
            <Text style={[styles.headerSubtitle, { color: colors.muted }]}>
              Updated {formattedDate}
            </Text>
          )}
        </View>

        {/* Base currency selector */}
        <View style={[styles.baseSelector, { backgroundColor: colors.card }]}>
          <Text style={[styles.baseLabel, { color: colors.muted }]}>Base currency</Text>
          <View style={styles.baseScroll}>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={FEATURED_CODES}
              keyExtractor={(item) => item}
              renderItem={({ item }) => {
                const meta = CURRENCY_META[item];
                const isSelected = item === baseCurrency;
                return (
                  <TouchableOpacity
                    style={[
                      styles.baseChip,
                      {
                        backgroundColor: isSelected ? colors.accent : colors.inputBg,
                        borderColor: isSelected ? colors.accent : colors.border,
                      },
                    ]}
                    onPress={() => setBaseCurrency(item)}
                  >
                    <Text style={styles.baseChipFlag}>{meta?.flag}</Text>
                    <Text style={[styles.baseChipCode, { color: isSelected ? '#fff' : colors.text }]}>
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              }}
              contentContainerStyle={{ paddingHorizontal: 12, gap: 8 }}
            />
          </View>
        </View>

        {/* Search */}
        <View style={[styles.searchContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.searchIcon, { color: colors.muted }]}>🔍</Text>
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search currencies..."
            placeholderTextColor={colors.muted}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={[styles.clearBtn, { color: colors.muted }]}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Rate list header */}
        <View style={[styles.tableHeader, { borderBottomColor: colors.border }]}>
          <Text style={[styles.tableHeaderText, { color: colors.muted }]}>Currency</Text>
          <Text style={[styles.tableHeaderText, { color: colors.muted }]}>
            Rate (per 1 {baseMeta?.flag} {baseCurrency})
          </Text>
        </View>

        {loading ? (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={[styles.loadingText, { color: colors.muted }]}>Loading rates...</Text>
          </View>
        ) : error ? (
          <View style={styles.centerContent}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={[styles.errorText, { color: colors.text }]}>Failed to load rates</Text>
            <TouchableOpacity style={[styles.retryBtn, { backgroundColor: colors.accent }]} onPress={fetchRates}>
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={filteredRates}
            keyExtractor={(item) => item.code}
            renderItem={({ item }) => (
              <View style={[styles.rateRow, { borderBottomColor: colors.border }]}>
                <View style={styles.rateLeft}>
                  <Text style={styles.rateFlag}>{item.flag}</Text>
                  <View>
                    <Text style={[styles.rateCode, { color: colors.text }]}>{item.code}</Text>
                    <Text style={[styles.rateName, { color: colors.muted }]}>{item.name}</Text>
                  </View>
                </View>
                <Text style={[styles.rateValue, { color: colors.accent }]}>
                  {formatRate(item.rate, item.code)}
                </Text>
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={[styles.emptyText, { color: colors.muted }]}>No currencies found</Text>
              </View>
            }
            ListFooterComponent={
              <TouchableOpacity style={styles.refreshFooter} onPress={fetchRates}>
                <Text style={[styles.refreshFooterText, { color: colors.accent }]}>↻ Refresh rates</Text>
              </TouchableOpacity>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const lightColors = {
  background: '#F5F7FA',
  card: '#FFFFFF',
  text: '#1A1D23',
  muted: '#8E9299',
  accent: '#0a7ea4',
  border: '#E8EAED',
  inputBg: '#F0F2F5',
  shadow: '#000',
};

const darkColors = {
  background: '#0F1117',
  card: '#1C1F26',
  text: '#ECEDEE',
  muted: '#6B7280',
  accent: '#38BDF8',
  border: '#2D3139',
  inputBg: '#252830',
  shadow: '#000',
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, paddingTop: 8 },
  header: { paddingHorizontal: 16, marginBottom: 16 },
  headerTitle: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 13, marginTop: 2 },

  baseSelector: {
    marginHorizontal: 16,
    borderRadius: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  baseLabel: {
    fontSize: 11,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  baseScroll: {},
  baseChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    gap: 4,
  },
  baseChipFlag: { fontSize: 14 },
  baseChipCode: { fontSize: 13, fontWeight: '600' },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 12,
    gap: 8,
  },
  searchIcon: { fontSize: 14 },
  searchInput: { flex: 1, fontSize: 15 },
  clearBtn: { fontSize: 14, paddingHorizontal: 4 },

  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  tableHeaderText: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },

  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  rateLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rateFlag: { fontSize: 26 },
  rateCode: { fontSize: 15, fontWeight: '600' },
  rateName: { fontSize: 12, marginTop: 1 },
  rateValue: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },

  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 15, marginTop: 8 },
  errorIcon: { fontSize: 40 },
  errorText: { fontSize: 18, fontWeight: '600' },
  retryBtn: { paddingHorizontal: 24, paddingVertical: 10, borderRadius: 8, marginTop: 8 },
  retryBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },

  emptyState: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 15 },

  refreshFooter: { padding: 20, alignItems: 'center' },
  refreshFooterText: { fontSize: 14, fontWeight: '600' },
});
