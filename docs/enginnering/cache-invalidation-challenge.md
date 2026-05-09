engineering challenge: cache invalidation in a search api

the problem
so i added redis to the kiray property search and immediately hit that classic distributed systems headache. basically, how do you keep search results from getting stale when the data underneath is changing every few minutes?

the setup
property listings are in redis

search results are cached by filter combos like city, type, and price

properties are getting added, updated, and deleted all the time

why this is actually hard
entity caching is easy. property:abc-123 is one key; you update the property, you delete the key. simple.

but search? a search for "condos in calgary" could be one key, and "condos under 500k" is another. one new listing might affect fifty different cached search results, and you can't really predict which keys to kill.

the stakes: if a buyer misses a new listing because they're looking at a 2-minute old cache, that's a lost sale. real money on the line here.

what i thought about doing

no caching at all
honestly, the simplest way. every search hits postgres, but as soon as traffic spikes to 1000 users, the db is going to melt. doesn't scale for what i'm building.

cache everything forever
super fast, but also super useless. buyers see "available" on stuff that sold yesterday, which is unacceptable for a marketplace.

precise key invalidation
the "perfect" way where you try to map every property update to specific search keys. way too complex for an mvp; i'd spend a week just writing the invalidation logic.

short ttl + clear on write (what i actually did)
keep search results for 2 minutes max. whenever any property is created or updated, just nuke the search cache. it's a "hammer" approach but it works.

the implementation
tiered ttls
not all data needs to be fresh to the second.
property details change rarely, so they get 5 minutes.

search results change constantly, so they get 2 minutes.

TypeScript
// property cache - 5 mins
await this.cacheManager.set(`property:${slug}`, result, 300);

// search cache - 2 mins
await this.cacheManager.set(`search:${JSON.stringify(filters)}`, result, 120);
the "nuke"
on any write operation:

TypeScript
await this.cacheManager.clear();
why clear everything? because i can't predict which search keys are dirty. it's safer to just wipe it and let the next person who searches rebuild it from the database.

the impact
without redis: 1000 searches = 1000 heavy db queries.

with redis: 1000 searches = maybe 10-15 db queries (the misses) and the rest come from ram.

load reduction: roughly 99%. postgres is much happier now.

lessons learned
phil karlton was right—cache invalidation is one of the two hard things in cs.

i also realized that "perfect is the enemy of shipped." i could have built a complex registry to track every key, but the short ttl + clear-on-write got me 90% of the way there in an afternoon.

next step (post-mvp) is probably a key registry pattern so i don't have to nuke the whole cache, but for where kiray is right now, this is the right trade-off.

stack
nestjs

postgres

redis

cache-manager
