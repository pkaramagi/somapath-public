import { ZambiaEceCatalogueRecordSchema, ZAMBIA_ECE_STARTER_COMPETENCE_ID } from '@somapath/shared';
import catalogueJson from '../../../data/curriculum/zm-ece-2024.json' with { type: 'json' };

const catalogue = ZambiaEceCatalogueRecordSchema.array().parse(catalogueJson);

export const ZAMBIA_ECE_STARTER_RECORD = (() => {
  const record = catalogue.find((candidate) => candidate.id === ZAMBIA_ECE_STARTER_COMPETENCE_ID);
  if (!record) throw new Error(`Missing Zambia ECE catalogue record ${ZAMBIA_ECE_STARTER_COMPETENCE_ID}.`);
  return record;
})();
