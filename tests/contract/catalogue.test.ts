import {it,expect} from 'vitest'
import {ERROR_CATALOGUE} from '@nuxt-layers/cryptographic'
const rows=[
 ['INVALID_INPUT','invalid','no'],['UNSUPPORTED_PROFILE','invalid','no'],['PROTECTION_REFUSED','forbidden','no'],['KEY_UNAVAILABLE','unavailable','conditional'],['VERIFICATION_FAILED','invalid','no'],['RESOURCE_LIMIT','throttled','conditional'],['PROVIDER_UNAVAILABLE','unavailable','conditional'],['STAGING_FAILED','unavailable','conditional'],['CLEANUP_UNCONFIRMED','unavailable','unknown'],['CANCELLED','conflict','conditional'],['TIMEOUT','unavailable','conditional'],['PROVIDER_OUTCOME_UNKNOWN','unavailable','unknown'],['INTERNAL_FAILURE','internal','unknown']
]
it('S09 source-owned exact catalogue',()=>{expect(ERROR_CATALOGUE).toMatchObject({schemaVersion:1,source:'cryptographic',revision:'1'});expect(ERROR_CATALOGUE.definitions).toHaveLength(rows.length);for(const [inputCode,category,retry] of rows){const code='cryptographic.'+inputCode.toLowerCase();expect(ERROR_CATALOGUE.definitions.filter(d=>d.inputCode===inputCode)).toEqual([{inputCode,category,retry,code,messageKey:code}])}expect(Object.isFrozen(ERROR_CATALOGUE.definitions)).toBe(true)})

