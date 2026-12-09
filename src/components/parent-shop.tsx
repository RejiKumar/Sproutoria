import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { premiumItems, resolveAccess, useBillingStore } from '@/billing';
import type { PremiumItem } from '@/billing/catalog';
import { useContentPack } from '@/data';
import { Button } from '@/design-system/Button';
import { Text } from '@/design-system/Text';
import { spacing } from '@/theme/spacing';

interface RowProps {
  item: PremiumItem;
  owned: boolean;
  onUnlock: (item: PremiumItem) => void;
  confirming: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function ShopRow({ item, owned, onUnlock, confirming, onConfirm, onCancel }: RowProps) {
  if (owned) {
    return (
      <View style={styles.row}>
        <Text variant="body">{item.name}</Text>
        <Text variant="caption" color="textMuted">
          Owned
        </Text>
      </View>
    );
  }

  if (confirming) {
    return (
      <View style={styles.confirm}>
        <Text variant="body">Confirm purchase of {item.name}?</Text>
        <View style={styles.actions}>
          <Button label="Cancel" variant="secondary" onPress={onCancel} />
          <Button label="Confirm" onPress={onConfirm} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <Text variant="body">{item.name}</Text>
      <View style={styles.actions}>
        <Text variant="caption" color="textMuted">
          Locked · available to parents
        </Text>
        <Button label="Unlock" onPress={() => onUnlock(item)} />
      </View>
    </View>
  );
}

export function ParentShop() {
  const { data: pack } = useContentPack();
  const { owned, catalog, status, initialize, purchase } = useBillingStore(
    useShallow((state) => ({
      owned: state.owned,
      catalog: state.catalog,
      status: state.status,
      initialize: state.initialize,
      purchase: state.purchase,
    })),
  );
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  useEffect(() => {
    const items = pack ? premiumItems(pack) : [];
    void initialize(items);
  }, [pack, initialize]);

  if (!pack) {
    return null;
  }

  const items = premiumItems(pack);
  const unavailable = status === 'unavailable';

  return (
    <View testID="parent-shop" style={styles.section}>
      <Text variant="heading">Premium extras</Text>

      {unavailable ? (
        <Text
          variant="caption"
          color="textMuted"
        >{`Purchases aren't available in this build yet.`}</Text>
      ) : null}

      {!unavailable && items.length === 0 ? (
        <Text variant="caption" color="textMuted">
          No premium extras in this pack yet.
        </Text>
      ) : null}

      {!unavailable && items.length > 0
        ? items.map((item) => {
            const isOwned = resolveAccess(item.id, owned) === 'owned';
            const offer = catalog.find((entry) => entry.itemId === item.id);
            return (
              <ShopRow
                key={item.id}
                item={item}
                owned={isOwned}
                confirming={confirmingId === item.id}
                onUnlock={(entry) => setConfirmingId(entry.id)}
                onConfirm={() => {
                  void purchase(offer ?? { itemId: item.id, priceLabel: '', currency: '' }).then(
                    () => setConfirmingId(null),
                  );
                }}
                onCancel={() => setConfirmingId(null)}
              />
            );
          })
        : null}

      {status === 'ready' ? (
        <View style={styles.actions}>
          <Button
            label="Restore purchases"
            variant="secondary"
            onPress={() => void useBillingStore.getState().restore()}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm, width: '100%' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  confirm: { gap: spacing.sm },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
