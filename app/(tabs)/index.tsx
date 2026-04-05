import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useColorScheme } from '@/hooks/use-color-scheme';

const API_URL = 'https://open.er-api.com/v6/latest/USD';

const POPULAR_CURRENCIES = [
  { code: 'USD', name: 'US Dollar', flag: '🇺🇸' },
  { code: 'EUR', name: 'Euro', flag: '🇪🇺' },
  { code: 'GBP', name: 'British Pound', flag: '🇬🇧' },
  { code: 'JPY', name: 'Japanese Yen', flag: '🇯🇵' },
  { code: 'CAD', name: 'Canadian Dollar', flag: '🇨🇦' },
  { code: 'AUD', name: 'Australian Dollar', flag: '🇦🇺' },
  { code: 'CHF', name: 'Swiss Franc', flag: '🇨🇭' },
  { code: 'CNY', name: 'Chinese Yuan', flag: '🇨🇳' },
  { code: 'INR', name: 'Indian Rupee', flag: '🇮🇳' },
  { code: 'MXN', name: 'Mexican Peso', flag: '🇲🇽' },
  { code: 'BRL', name: 'Brazilian Real', flag: '🇧🇷' },
  { code: 'KRW', name: 'South Korean Won', flag: '🇰🇷' },
  { code: 'SGD', name: 'Singapore Dollar', flag: '🇸🇬' },
  { code: 'HKD', name: 'Hong Kong Dollar', flag: '🇭🇰' },
  { code: 'NOK', name: 'Norwegian Krone', flag: '🇳🇴' },
  { code: 'SEK', name: 'Swedish Krona', flag: '🇸🇪' },
  { code: 'DKK', name: 'Danish Krone', flag: '🇩🇰' },
  { code: 'NZD', name: 'New Zealand Dollar', flag: '🇳🇿' },
  { code: 'ZAR', name: 'South African Rand', flag: '🇿🇦' },
  { code: 'TRY', name: 'Turkish Lira', flag: '🇹🇷' },
  { code: 'SAR', name: 'Saudi Riyal', flag: '🇸🇦' },
  { code: 'AED', name: 'UAE Dirham', flag: '🇦🇪' },
  { code: 'THB', name: 'Thai Baht', flag: '🇹🇭' },
  { code: 'PLN', name: 'Polish Złoty', flag: '🇵🇱' },
  { code: 'IDR', name: 'Indonesian Rupiah', flag: '🇮🇩' },
];

interface Rates {
  [key: string]: number;
}

function formatAmount(value: number, code: string): string {
  if (!isFinite(value)) return '—';
  const decimals = ['JPY', 'KRW', 'IDR'].includes(code) ? 0 : 2;
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function CurrencyPickerModal({
  visible,
  selected,
  onSelect,
  onClose,
  isDark,
}: {
  visible: boolean;
  selected: string;
  onSelect: (code: string) => void;
  onClose: () => void;
  isDark: boolean;
}) {
  const [search, setSearch] = useState('');
  const filtered = POPULAR_CURRENCIES.filter(
    (c) =>
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      c.name.toLowerCase().includes(search.toLowerCase())
  );
  const colors = isDark ? darkColors : lightColors;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Select Currency</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={[styles.closeBtnText, { color: colors.accent }]}>Done</Text>
            </TouchableOpacity>
          </View>
          <TextInput
            style={[styles.searchInput, { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.border }]}
            placeholder="Search currency..."
            placeholderTextColor={colors.muted}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
          />
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.code}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.currencyRow,
                  item.code === selected && { backgroundColor: colors.selectedBg },
                ]}
                onPress={() => {
                  onSelect(item.code);
                  setSearch('');
                  onClose();
                }}
              >
                <Text style={styles.currencyFlag}>{item.flag}</Text>
                <View style={styles.currencyInfo}>
                  <Text style={[styles.currencyCode, { color: colors.text }]}>{item.code}</Text>
                  <Text style={[styles.currencyName, { color: colors.muted }]}>{item.name}</Text>
                </View>
                {item.code === selected && (
                  <Text style={[styles.checkmark, { color: colors.accent }]}>✓</Text>
                )}
              </TouchableOpacity>
            )}
            ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: colors.border }]} />}
          />
        </View>
      </View>
    </Modal>
  );
}

export default function ConverterScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? darkColors : lightColors;

  const [rates, setRates] = useState<Rates | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('EUR');
  const [amount, setAmount] = useState('1');
  const [pickerTarget, setPickerTarget] = useState<'from' | 'to' | null>(null);

  const fetchRates = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.result !== 'success') throw new Error('API error');
      setRates(data.rates);
      setLastUpdated(data.time_last_update_utc ?? null);
    } catch (e: any) {
      setError(e.message ?? 'Failed to fetch rates');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRates();
  }, [fetchRates]);

  const convertedAmount = (() => {
    if (!rates || !amount) return null;
    const numeric = parseFloat(amount.replace(/,/g, ''));
    if (isNaN(numeric)) return null;
    const fromRate = rates[fromCurrency];
    const toRate = rates[toCurrency];
    if (!fromRate || !toRate) return null;
    return (numeric / fromRate) * toRate;
  })();

  const exchangeRate = (() => {
    if (!rates) return null;
    const fromRate = rates[fromCurrency];
    const toRate = rates[toCurrency];
    if (!fromRate || !toRate) return null;
    return toRate / fromRate;
  })();

  const swapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const fromCurrencyInfo = POPULAR_CURRENCIES.find((c) => c.code === fromCurrency);
  const toCurrencyInfo = POPULAR_CURRENCIES.find((c) => c.code === toCurrency);

  const formattedDate = lastUpdated
    ? new Date(lastUpdated).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Currency Converter</Text>
          {formattedDate && (
            <Text style={[styles.headerSubtitle, { color: colors.muted }]}>
              Updated {formattedDate}
            </Text>
          )}
        </View>

        {loading ? (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={[styles.loadingText, { color: colors.muted }]}>Fetching live rates...</Text>
          </View>
        ) : error ? (
          <View style={styles.centerContent}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={[styles.errorText, { color: colors.text }]}>Failed to load rates</Text>
            <Text style={[styles.errorDetail, { color: colors.muted }]}>{error}</Text>
            <TouchableOpacity style={[styles.retryBtn, { backgroundColor: colors.accent }]} onPress={fetchRates}>
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
              <View style={styles.fieldLabel}>
                <Text style={[styles.label, { color: colors.muted }]}>From</Text>
              </View>
              <View style={[styles.inputRow, { borderColor: colors.border, backgroundColor: colors.inputBg }]}>
                <TouchableOpacity
                  style={styles.currencySelector}
                  onPress={() => setPickerTarget('from')}
                >
                  <Text style={styles.flagLarge}>{fromCurrencyInfo?.flag ?? '🌐'}</Text>
                  <Text style={[styles.selectorCode, { color: colors.text }]}>{fromCurrency}</Text>
                  <Text style={[styles.chevron, { color: colors.muted }]}>▾</Text>
                </TouchableOpacity>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <TextInput
                  style={[styles.amountInput, { color: colors.text }]}
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={colors.muted}
                />
              </View>

              <View style={styles.swapRow}>
                <View style={[styles.swapLine, { backgroundColor: colors.border }]} />
                <TouchableOpacity
                  style={[styles.swapBtn, { backgroundColor: colors.accent }]}
                  onPress={swapCurrencies}
                >
                  <Text style={styles.swapIcon}>⇅</Text>
                </TouchableOpacity>
                <View style={[styles.swapLine, { backgroundColor: colors.border }]} />
              </View>

              <View style={styles.fieldLabel}>
                <Text style={[styles.label, { color: colors.muted }]}>To</Text>
              </View>
              <View style={[styles.inputRow, { borderColor: colors.border, backgroundColor: colors.inputBg }]}>
                <TouchableOpacity
                  style={styles.currencySelector}
                  onPress={() => setPickerTarget('to')}
                >
                  <Text style={styles.flagLarge}>{toCurrencyInfo?.flag ?? '🌐'}</Text>
                  <Text style={[styles.selectorCode, { color: colors.text }]}>{toCurrency}</Text>
                  <Text style={[styles.chevron, { color: colors.muted }]}>▾</Text>
                </TouchableOpacity>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <View style={styles.resultContainer}>
                  <Text style={[styles.resultAmount, { color: colors.accent }]} numberOfLines={1}>
                    {convertedAmount !== null ? formatAmount(convertedAmount, toCurrency) : '—'}
                  </Text>
                </View>
              </View>

              {exchangeRate !== null && (
                <View style={[styles.rateInfo, { borderTopColor: colors.border }]}>
                  <Text style={[styles.rateText, { color: colors.muted }]}>
                    1 {fromCurrency} = {formatAmount(exchangeRate, toCurrency)} {toCurrency}
                  </Text>
                  <TouchableOpacity onPress={fetchRates}>
                    <Text style={[styles.refreshText, { color: colors.accent }]}>↻ Refresh</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <Text style={[styles.quickLabel, { color: colors.muted }]}>Quick amounts</Text>
            <View style={styles.quickAmounts}>
              {['10', '50', '100', '500', '1000'].map((q) => (
                <TouchableOpacity
                  key={q}
                  style={[
                    styles.quickBtn,
                    {
                      backgroundColor: amount === q ? colors.accent : colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => setAmount(q)}
                >
                  <Text style={[styles.quickBtnText, { color: amount === q ? '#fff' : colors.text }]}>
                    {q}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </View>

      <CurrencyPickerModal
        visible={pickerTarget === 'from'}
        selected={fromCurrency}
        onSelect={setFromCurrency}
        onClose={() => setPickerTarget(null)}
        isDark={isDark}
      />
      <CurrencyPickerModal
        visible={pickerTarget === 'to'}
        selected={toCurrency}
        onSelect={setToCurrency}
        onClose={() => setPickerTarget(null)}
        isDark={isDark}
      />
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
  inputBg: '#F9FAFB',
  selectedBg: '#EBF5FA',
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
  selectedBg: '#1E3A4A',
  shadow: '#000',
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
  header: { marginBottom: 20 },
  headerTitle: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 13, marginTop: 2 },

  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 15, marginTop: 8 },
  errorIcon: { fontSize: 40 },
  errorText: { fontSize: 18, fontWeight: '600' },
  errorDetail: { fontSize: 14 },
  retryBtn: { paddingHorizontal: 24, paddingVertical: 10, borderRadius: 8, marginTop: 8 },
  retryBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },

  card: {
    borderRadius: 16,
    padding: 16,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  fieldLabel: { marginBottom: 6 },
  label: { fontSize: 13, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 0.5 },

  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
    height: 60,
  },
  currencySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 6,
    minWidth: 110,
  },
  flagLarge: { fontSize: 24 },
  selectorCode: { fontSize: 17, fontWeight: '700' },
  chevron: { fontSize: 14 },
  divider: { width: 1, height: 36 },
  amountInput: {
    flex: 1,
    fontSize: 22,
    fontWeight: '600',
    paddingHorizontal: 14,
    height: '100%',
  },
  resultContainer: {
    flex: 1,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  resultAmount: {
    fontSize: 22,
    fontWeight: '700',
  },

  swapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 14,
  },
  swapLine: { flex: 1, height: 1 },
  swapBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 12,
  },
  swapIcon: { fontSize: 18, color: '#fff', fontWeight: '700' },

  rateInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  rateText: { fontSize: 13 },
  refreshText: { fontSize: 13, fontWeight: '600' },

  quickLabel: {
    fontSize: 13,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 20,
    marginBottom: 10,
  },
  quickAmounts: { flexDirection: 'row', gap: 8 },
  quickBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  quickBtnText: { fontSize: 14, fontWeight: '600' },

  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 16,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  closeBtn: { padding: 4 },
  closeBtnText: { fontSize: 16, fontWeight: '600' },
  searchInput: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
  },
  currencyFlag: { fontSize: 26 },
  currencyInfo: { flex: 1 },
  currencyCode: { fontSize: 15, fontWeight: '600' },
  currencyName: { fontSize: 13, marginTop: 1 },
  checkmark: { fontSize: 16, fontWeight: '700' },
  separator: { height: 1, marginLeft: 62 },
});
