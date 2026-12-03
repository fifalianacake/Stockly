import { toastController } from '@ionic/vue';
import { alertCircleOutline, checkmarkCircleOutline } from 'ionicons/icons';

async function afficher(message: string, icon: string, cssClass: string, duration = 2500): Promise<void> {
  const toast = await toastController.create({ message, icon, cssClass, duration, position: 'top' });
  await toast.present();
}

export function useToast(): { succes: (message: string) => Promise<void>; erreur: (message: string) => Promise<void> } {
  return {
    succes: (message) => afficher(message, checkmarkCircleOutline, 'app-toast-succes'),
    erreur: (message) => afficher(message, alertCircleOutline, 'app-toast-erreur', 5000),
  };
}
