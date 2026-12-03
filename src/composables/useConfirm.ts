import { alertController } from '@ionic/vue';

/** `if (await confirmer('Supprimer ?')) …` : false si « Non » ou fermeture. */
export function useConfirm(): { confirmer: (message: string, titre?: string) => Promise<boolean> } {
  async function confirmer(message: string, titre = 'Confirmation'): Promise<boolean> {
    const alerte = await alertController.create({
      header: titre,
      message,
      buttons: [
        { text: 'Non', role: 'cancel' },
        { text: 'Oui', role: 'confirm' },
      ],
    });
    await alerte.present();
    const { role } = await alerte.onDidDismiss();
    return role === 'confirm';
  }

  return { confirmer };
}
