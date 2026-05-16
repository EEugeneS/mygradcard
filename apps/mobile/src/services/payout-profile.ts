import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { PayoutProfile } from '@/types/user';

const PAYOUT_PROFILES_COLLECTION = 'payoutProfiles';

function clean(value: string | undefined): string {
  return (value || '').trim();
}

export async function getPayoutProfile(uid: string): Promise<PayoutProfile | null> {
  const payoutRef = doc(db, PAYOUT_PROFILES_COLLECTION, uid);
  const snapshot = await getDoc(payoutRef);
  if (!snapshot.exists()) {
    return null;
  }

  return snapshot.data() as PayoutProfile;
}

export async function savePayoutProfile(params: {
  uid: string;
  name: string;
  routingNumber: string;
  accountNumber: string;
}): Promise<PayoutProfile> {
  const payoutRef = doc(db, PAYOUT_PROFILES_COLLECTION, params.uid);
  const existing = await getDoc(payoutRef);
  const existingData = existing.exists() ? existing.data() : null;
  const data = {
    uid: params.uid,
    name: clean(params.name),
    routingNumber: clean(params.routingNumber).replace(/\D/g, ''),
    accountNumber: clean(params.accountNumber).replace(/\D/g, ''),
    createdAt: existingData?.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(payoutRef, data);
  const snapshot = await getDoc(payoutRef);
  return snapshot.data() as PayoutProfile;
}
