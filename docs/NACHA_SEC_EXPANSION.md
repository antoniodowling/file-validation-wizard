# NACHA SEC expansion (#75)

Adds CIE, ARC, BOC, POP and IAT to the existing origination parser. The four domestic layouts and check-conversion rules are adapted from the preserved original PR #77 at 93ab7284cdf09553b0879c127116384f7a27363e. The old register recorded its public and third-party source limitations; no authenticated current Rules subscription was accessed.

## Sources

- [Nacha ACH Developer Guide](https://achdevguide.nacha.org/ach-file-overview): common record and service-class semantics.
- [Nacha IAT FAQs](https://www.nacha.org/content/international-ach-transactions-faqs): IAT entry types, prenotes and mandatory addenda.
- [Federal Reserve IAT FAQ](https://www.frbservices.org/resources/financial-services/fedach-services-resources/ach-faq/international-ach-transaction-iat-faq/): count limits and field meanings.
- [Public IAT field layouts](https://developer.gs.com/docs/services/transaction-banking/ach-file/): corroboration of column positions and optional addenda. Do not copy bank-specific cutoff, routing or product constraints.
- [Nacha March 2027 changes](https://www.nacha.org/rules/international-ach-transactions-iat): the new optional date-of-birth field and non-bank financial agency identifiers. This increment intentionally does not validate optional DOB/identifier content or assume an immutable reserved area in those addenda.

Additional transaction-code corroboration: [KeyBank transaction code definitions](https://developers.keybank.com/parameter-codes) identifies code 56 as return/NOC, not a forward entry. [Moov IAT layout](https://moov-io.github.io/ach/file-structure/) confirms separate type-17 and type-18 sequence numbers at columns 84–87. The Goldman Sachs type-18 field table differs at these columns; use the separately sequenced layout for this implementation.

IAT validates structural fields only, not foreign account validity, sanctions screening, FX settlement, secondary-SEC rules or bank-specific acceptance. The active origination profile does not admit returns/NOCs. Existing domestic checks are unchanged except for the new cohort; no broad registry refactor.

All synthetic files in docs/test-files/issue-75 are safe test input, not payment instructions.