import { initializeApp, type FirebaseOptions } from "firebase/app";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { collection, deleteDoc, doc, getFirestore, onSnapshot, setDoc } from "firebase/firestore";

export type Progress = {
  read(id: string): string | null;
  write(id: string, period: string | null): Promise<void>;
};

export function connectGoogle(options: FirebaseOptions, guest: Progress, update: (store: Progress | null) => void) {
  const app = initializeApp(options);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const button = document.querySelector<HTMLButtonElement>("#login")!;
  const account = document.querySelector<HTMLElement>("#account")!;
  const status = document.querySelector<HTMLElement>("#progressStatus")!;
  let stop: (() => void) | undefined;
  button.onclick = async () => {
    button.disabled = true;
    status.textContent = "";
    try {
      if (auth.currentUser) await signOut(auth);
      else await signInWithPopup(auth, new GoogleAuthProvider());
    } catch { status.textContent = "ログイン状態を変更できませんでした。"; }
    finally { button.disabled = false; }
  };
  onAuthStateChanged(auth, user => {
    stop?.();
    status.textContent = "";
    button.hidden = false;
    button.textContent = user ? "ログアウト" : "Googleでログイン";
    account.textContent = user ? (user.email ?? "Googleアカウント") : "実施状況はこのブラウザに保存";
    update(user ? null : guest);
    if (!user) return;
    const records = collection(db, "users", user.uid, "quests");
    stop = onSnapshot(records, snapshot => {
      if (auth.currentUser?.uid !== user.uid) return;
      const values = new Map(snapshot.docs.map(item => [item.id, item.get("period")]));
      update({
        read: id => values.get(id) ?? null,
        async write(id, period) {
          const ref = doc(records, id);
          if (period === null) await deleteDoc(ref);
          else await setDoc(ref, { period });
        },
      });
    }, () => {
      if (auth.currentUser?.uid !== user.uid) return;
      update(null);
      status.textContent = "アカウントの実施状況を読み込めませんでした。再ログインしてください。";
    });
  });
}
