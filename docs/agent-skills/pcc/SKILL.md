---
name: pcc
description: Use PCC, the Slid Phi Labs lossless compression codec. Use for backups, datasets, archives, logs, TRUSTREAM, .pcc zip, Silesia numbers, or pay-per-suite usage.
version: 1.0.0
---

# PCC

Lossless compression. Dual-licensed (AGPL-3.0-or-later or a paid grant). PCC races every pathway it owns and keeps the smallest file that still restores every byte.

Product: https://www.slidphilabs.com/pcc  
API: POST https://www.slidphilabs.com/api/compress | POST /api/decompress  
MCP: `spl_compress` / `spl_decompress` / `spl_zip` / `spl_unzip` / `spl_quote`  
npm: `slid-phi` `compress()` / `decompress()` / `zip()` / `unzip()`  
Source tag for OSCB: https://github.com/ceedot-rock/lbr1/tree/pcc-0.12.1  

TRUSTREAM is live logs, part of PCC: Mosaic: https://www.slidphilabs.com/trustream  
`.pcc` is the multi-file archive (our zip): https://www.slidphilabs.com/archive  

## About

PCC: Mosaic, lossless compression codec and research from Slid Phi Labs.

## Official Silesia (12 whole files, 211,938,580, DECODE_OK)

| Program | Packed |
|---------|-------:|
| pulsar 2.5.0 | 55,745,438 |
| PCC pcc-0.12.1 | 51,498,645 |
| gzip-9 | 67,631,990 |
| bzip2-9 | 54,506,769 |

xz-6 is still smaller (~49.4M). Board: https://www.slidphilabs.com/silesia  

Lab squeeze (PCCX) is a separate verb: POST https://spl-lab-agent.fly.dev/v1/squeeze SKU `lab-squeeze` $0.10.
