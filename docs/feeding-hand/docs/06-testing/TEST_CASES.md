# Test Cases

All are **Not Run**. Actual result is blank until executed. Cases 001 to 025 follow the required coverage order.

## TC-001: Registration and login
| Field | Detail |
|---|---|
| Preconditions | Unused email |
| Steps | Sign up as donor and claimer; verify; log in; try wrong password |
| Expected | Correct dashboard; generic failure message |
| Actual | |
| Status | Not Run |

## TC-002: Role permissions
| Field | Detail |
|---|---|
| Preconditions | Users of each role |
| Steps | Call donor, claimer, admin endpoints with wrong roles; sign up sending role=admin; edit another donor's listing |
| Expected | All denied; no admin created |
| Actual | |
| Status | Not Run |

## TC-003: Donor verification
| Field | Detail |
|---|---|
| Preconditions | Unverified donor |
| Steps | Attempt publish; verify email; admin approves organisation |
| Expected | 403 before; levels shown correctly after |
| Actual | |
| Status | Not Run |

## TC-004: Claimer verification
| Field | Detail |
|---|---|
| Preconditions | Unverified claimer |
| Steps | Attempt reserve; verify email; submit evidence |
| Expected | 403 before; allowed after |
| Actual | |
| Status | Not Run |

## TC-005: AI extraction
| Field | Detail |
|---|---|
| Preconditions | Donor; mocked and live AI |
| Steps | Submit complete message |
| Expected | Valid fields match text; nothing published |
| Actual | |
| Status | Not Run |

## TC-006: Missing field clarification
| Field | Detail |
|---|---|
| Preconditions | Donor |
| Steps | Omit quantity, expiry and allergens |
| Expected | Questions shown; nulls and unknown kept; publish blocked |
| Actual | |
| Status | Not Run |

## TC-007: Invalid AI output
| Field | Detail |
|---|---|
| Preconditions | Mock returns bad JSON, negative quantity, injected instruction |
| Steps | Extract |
| Expected | Rejected or constrained; no state change |
| Actual | |
| Status | Not Run |

## TC-008: Manual listing fallback
| Field | Detail |
|---|---|
| Preconditions | AI disabled |
| Steps | Fill form manually |
| Expected | Listing can be published |
| Actual | |
| Status | Not Run |

## TC-009: Donor listing confirmation
| Field | Detail |
|---|---|
| Preconditions | Draft preview |
| Steps | Leave without confirming; then edit and confirm |
| Expected | No listing before; edited values saved |
| Actual | |
| Status | Not Run |

## TC-010: Map pin confirmation
| Field | Detail |
|---|---|
| Preconditions | pending_confirmation listing |
| Steps | Try publish without pin; drag and confirm |
| Expected | Blocked, then coordinates and time saved |
| Actual | |
| Status | Not Run |

## TC-011: Listing publication
| Field | Detail |
|---|---|
| Preconditions | All fields and pin |
| Steps | Publish; view as claimer |
| Expected | active; visible without exact address |
| Actual | |
| Status | Not Run |

## TC-012: Listing expiry
| Field | Detail |
|---|---|
| Preconditions | Listing past cutoff, job not run |
| Steps | View feed; reserve; verify an old claim |
| Expected | Hidden and refused |
| Actual | |
| Status | Not Run |

## TC-013: Reservation
| Field | Detail |
|---|---|
| Preconditions | 10 portions |
| Steps | Reserve 3; retry with same Idempotency-Key |
| Expected | One claim; 7 remain |
| Actual | |
| Status | Not Run |

## TC-014: Concurrent reservation
| Field | Detail |
|---|---|
| Preconditions | 10 portions, two claimers |
| Steps | Send two requests for 7 simultaneously, repeated |
| Expected | Exactly one 201, one 409; 3 remain |
| Actual | |
| Status | Not Run |

## TC-015: Insufficient stock
| Field | Detail |
|---|---|
| Preconditions | 2 portions |
| Steps | Reserve 3, 0 and -1 |
| Expected | 409 for 3; 422 for others; unchanged |
| Actual | |
| Status | Not Run |

## TC-016: QR generation
| Field | Detail |
|---|---|
| Preconditions | reserved claim |
| Steps | Request code twice; inspect database |
| Expected | Old code revoked; only hashes stored; no personal data in payload |
| Actual | |
| Status | Not Run |

## TC-017: Invalid QR
| Field | Detail |
|---|---|
| Preconditions | reserved claim |
| Steps | Verify random token; token of another claim |
| Expected | TOKEN_INVALID |
| Actual | |
| Status | Not Run |

## TC-018: Expired QR
| Field | Detail |
|---|---|
| Preconditions | Token past TTL |
| Steps | Verify |
| Expected | TOKEN_EXPIRED |
| Actual | |
| Status | Not Run |

## TC-019: QR replay
| Field | Detail |
|---|---|
| Preconditions | Token already used |
| Steps | Verify again; also two simultaneous scans |
| Expected | Exactly one success |
| Actual | |
| Status | Not Run |

## TC-020: Unauthorized pickup verification
| Field | Detail |
|---|---|
| Preconditions | Second donor and a claimer |
| Steps | Verify valid token |
| Expected | 403; token not consumed |
| Actual | |
| Status | Not Run |

## TC-021: Duplicate confirmation
| Field | Detail |
|---|---|
| Preconditions | pickup_pending |
| Steps | Each party confirms twice |
| Expected | One row each; collected once |
| Actual | |
| Status | Not Run |

## TC-022: Donor handover
| Field | Detail |
|---|---|
| Preconditions | Verified token |
| Steps | Only donor confirms |
| Expected | Stays pickup_pending |
| Actual | |
| Status | Not Run |

## TC-023: Claimer receipt
| Field | Detail |
|---|---|
| Preconditions | Donor confirmed |
| Steps | Claimer confirms; also try before any scan |
| Expected | collected; early attempt 409 |
| Actual | |
| Status | Not Run |

## TC-024: Dashboard updates
| Field | Detail |
|---|---|
| Preconditions | Collected claim |
| Steps | Open all dashboards |
| Expected | Counts equal database |
| Actual | |
| Status | Not Run |

## TC-025: Admin operations
| Field | Detail |
|---|---|
| Preconditions | Admin, pending items |
| Steps | Approve, reject, resolve report |
| Expected | Status and reviewer recorded; non-admin 403 |
| Actual | |
| Status | Not Run |

## TC-026: Claim cancellation
| Field | Detail |
|---|---|
| Preconditions | full listing with reserved claim |
| Steps | Cancel twice |
| Expected | Stock restored once; listing active; token revoked |
| Actual | |
| Status | Not Run |

## TC-027: Listing cancellation
| Field | Detail |
|---|---|
| Preconditions | Listing with open claims |
| Steps | Cancel |
| Expected | Claims cancelled; tokens rejected |
| Actual | |
| Status | Not Run |

## TC-028: Problem report
| Field | Detail |
|---|---|
| Preconditions | Signed-in claimer |
| Steps | File report |
| Expected | Appears in admin queue |
| Actual | |
| Status | Not Run |

## TC-029: Audit log
| Field | Detail |
|---|---|
| Preconditions | Run core journey |
| Steps | Inspect log; attempt client update/delete |
| Expected | Events present; append-only; no tokens |
| Actual | |
| Status | Not Run |

## TC-030: Feed filters
| Field | Detail |
|---|---|
| Preconditions | Mixed listings incl. unknown allergens |
| Steps | Exclude nuts |
| Expected | Listings with nuts or unknown hidden |
| Actual | |
| Status | Not Run |

## TC-031: Profile
| Field | Detail |
|---|---|
| Preconditions | Signed-in user |
| Steps | Edit name; attempt to set role or verification |
| Expected | Name saved; others rejected |
| Actual | |
| Status | Not Run |

## TC-032: RLS and error safety
| Field | Detail |
|---|---|
| Preconditions | Direct Supabase client with user key |
| Steps | Read tokens and others' claims; write stock; force an error |
| Expected | No rows or denied; no stack trace |
| Actual | |
| Status | Not Run |

## TC-033: Mobile and accessibility
| Field | Detail |
|---|---|
| Preconditions | 360 px device |
| Steps | Complete journey by touch and keyboard; deny camera |
| Expected | Usable; paste fallback works |
| Actual | |
| Status | Not Run |

## TC-034: Feed performance
| Field | Detail |
|---|---|
| Preconditions | 1,000 seeded listings |
| Steps | Page through feed under load |
| Expected | Paginated; meets NFR-006 target |
| Actual | |
| Status | Not Run |
