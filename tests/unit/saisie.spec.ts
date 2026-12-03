import { IonInput } from '@ionic/vue';
import { mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';

import QtyInput from '@/components/QtyInput.vue';

describe('QtyInput', () => {
  test('accepte la virgule et refuse le texte', () => {
    const w = mount(QtyInput, { props: { modelValue: null } });
    const input = w.findComponent(IonInput);
    input.vm.$emit('ionInput', { detail: { value: '2,5' } });
    input.vm.$emit('ionInput', { detail: { value: 'abc' } });
    expect(w.emitted('update:modelValue')).toEqual([[2.5], [null]]);
  });

  test('− ne descend pas sous zéro', async () => {
    const w = mount(QtyInput, { props: { modelValue: 0.5 } });
    await w.find('[aria-label="Diminuer"]').trigger('click');
    expect(w.emitted('update:modelValue')).toEqual([[0]]);
  });
});
