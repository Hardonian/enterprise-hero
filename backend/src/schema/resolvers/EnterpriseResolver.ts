import { Resolver, Query } from 'type-graphql';
import { ServiceMeta } from '../types/ServiceMeta';

const startedAt = Date.now();

@Resolver()
export class EnterpriseResolver {
  @Query(() => String)
  health(): string {
    return 'ok';
  }

  @Query(() => ServiceMeta)
  service(): ServiceMeta {
    return { mode: 'no-db+shopify', version: 'eh-shopify-pack-1', uptime: `${Math.floor((Date.now()-startedAt)/1000)}s` };
  }
}
