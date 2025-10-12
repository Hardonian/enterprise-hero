import { ObjectType, Field } from 'type-graphql';

@ObjectType()
export class ServiceMeta {
  @Field() mode!: string;
  @Field() version!: string;
  @Field() uptime!: string;
}
