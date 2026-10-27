import { ZambiaEceCatalogueRecordSchema, ZAMBIA_ECE_STARTER_COMPETENCE_ID, type ZambiaEceCatalogueRecord } from '@somapath/shared';
import catalogueJson from '../../../data/curriculum/zm-ece-2024.json' with { type: 'json' };

export const ZAMBIA_ECE_CATALOGUE: readonly ZambiaEceCatalogueRecord[] = ZambiaEceCatalogueRecordSchema.array().parse(catalogueJson);

export function findZambiaEceRecord(competenceId: string): ZambiaEceCatalogueRecord | undefined {
  return ZAMBIA_ECE_CATALOGUE.find((record) => record.id === competenceId);
}

export const ZAMBIA_ECE_STARTER_RECORD = (() => {
  const record = findZambiaEceRecord(ZAMBIA_ECE_STARTER_COMPETENCE_ID);
  if (!record) throw new Error(`Missing Zambia ECE catalogue record ${ZAMBIA_ECE_STARTER_COMPETENCE_ID}.`);
  return record;
})();
