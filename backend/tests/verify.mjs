import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { applyMigrations, connectDatabase } from '../database.mjs';
import { validateSubmission, parsePaise } from '../../shared/listingValidation.ts';
import { submission } from './fixture.mjs';
import { matchesStoredFile } from '../fileValidation.ts';

const rules = {
  supportedLocation: (city, state = 'Tamil Nadu') => city === 'Chennai' && state === 'Tamil Nadu',
  currentYear: 2026,
};

const routes = {
  submitted: ['under_review'],
  under_review: ['more_info_required','approved','rejected'],
  more_info_required: ['submitted','rejected'],
  approved: ['published','rejected','archived'],
  published: ['inactive','archived'],
  inactive: ['published','archived'],
  rejected: ['under_review','archived'],
  archived: [],
};

export async function verify(url) {
  await test(url ? 'Neon dev branch' : 'PGlite', async t => {
    const db = await connectDatabase(url);
    const query = async (sql, params = []) => (await db.query(sql, params)).rows;
    const one = async (...args) => (await query(...args))[0];
    const run = (sql, ...args) => db.query(sql, args);
    // Each negative assertion needs a savepoint because PostgreSQL aborts the transaction.
    async function fails(sql, code = '23514', params = []) {
      await db.exec('SAVEPOINT invalid');
      try {
        await assert.rejects(async () => {
          await db.query(sql,params);
          await db.exec('SET CONSTRAINTS ALL IMMEDIATE');
        }, {code});
      } finally {
        await db.exec('ROLLBACK TO invalid; RELEASE invalid');
      }
    }
    // Column names here come exclusively from the internal fixture.
    async function insert(table, fields) {
      const keys = Object.keys(fields);
      const placeholders = keys.map((key,i) => '$'+(i+1)+(key === 'preferred_periods' ? '::text[]::moveon.period[]' : ''));
      return (await one(`INSERT INTO moveon.${table} (${keys}) VALUES (${placeholders}) RETURNING id`,
        Object.values(fields))).id;
    }
    try {
      await db.exec('BEGIN');
      const files = await applyMigrations(db);
      t.diagnostic('Applied '+files.join(', '));
      const fixture = submission();
      const owner = await insert('owners',fixture.owner);
      const key = randomUUID();
      const vehicle = {...fixture.vehicle, owner_id:owner, idempotency_key:key};
      const id = await insert('listings',vehicle);
      const addConsents = listing => run(`INSERT INTO moveon.consents(listing_id,kind,policy_version)
        SELECT $1,kind,'test-v1' FROM unnest(ARRAY['terms','privacy','accuracy_authority','contact']) kind`,listing);
      await addConsents(id);
      await run(`INSERT INTO moveon.rates(listing_id,period,owner_paise,quote_required)
        VALUES ($1,'daily',123456,false),($1,'event',NULL,true)`,id);
      await db.exec('SET CONSTRAINTS ALL IMMEDIATE; SET CONSTRAINTS ALL DEFERRED');
      const change = (status, reason=null, actor='cognito-test-sub') =>
        run('SELECT moveon.transition($1,$2,$3,$4)',id,status,actor,reason);
      const visible = () => query('SELECT * FROM moveon.published_vehicles');
      const price = () => run(`UPDATE moveon.rates SET commission_type='percent',commission_value=12.5,
        customer_paise=142222 WHERE listing_id=$1 AND period='daily'`,id);
      const review = async () => { await change('under_review'); await change('approved'); };
      const scenario = (name, fn) => t.test(name, async () => {
        await db.exec('SAVEPOINT scenario');
        try {
          await fn();
          await db.exec('SET CONSTRAINTS ALL IMMEDIATE');
        } finally {
          await db.exec('ROLLBACK TO scenario; RELEASE scenario');
        }
      });

      await scenario('Reference, submitted status, notification, idempotency and non-public default', async () => {
        const listing = await one('SELECT reference,status FROM moveon.listings');
        assert.equal(listing.reference,'MOV-LST-000001');
        assert.equal(listing.status,'submitted');
        assert.equal((await query('SELECT * FROM moveon.notifications')).length,1);
        assert.deepEqual(await visible(),[]);
        await assert.rejects(insert('listings',vehicle),{code:'23505'});
        await db.exec('ROLLBACK TO scenario');
        assert.equal((await query('SELECT id FROM moveon.listings')).length,1);
      });
      await scenario('Matching contacts do not merge and one owner can list twice',async()=>{
        assert.notEqual(await insert('owners',fixture.owner),owner);
        const second=await insert('listings',{...vehicle,idempotency_key:randomUUID()});
        await addConsents(second);
        await run("INSERT INTO moveon.rates VALUES ($1,'weekly',25000)",second);
        assert.equal((await query('SELECT id FROM moveon.listings WHERE owner_id=$1',[owner])).length,2);
      });
      await scenario('All 64 state pairs match the brief',async()=>{
        for(const [from,targets] of Object.entries(routes)) {
          for(const to of Object.keys(routes)) {
            const {allowed}=await one('SELECT moveon.allowed_transition($1,$2) AS allowed',[from,to]);
            assert.equal(allowed,targets.includes(to),from+' -> '+to);
          }
        }
      });
      await scenario('Direct status bypass, missing admin and blank decisions fail',async()=>{
        await fails("UPDATE moveon.listings SET status='published'");
        await fails("UPDATE moveon.listings SET status='under_review'");
        await change('under_review');
        for(const target of ['more_info_required','rejected']) {
          await fails('SELECT moveon.transition($1,$2,$3,$4)','23514',[id,target,'sub','  ']);
        }
      });
      await scenario('Rejection, reopen, more info and resubmission have immutable history',async()=>{
        await change('under_review'); await change('rejected','Incorrect details');
        assert.deepEqual(await visible(),[]);
        await change('under_review'); await change('more_info_required','Missing evidence');
        await change('submitted',null,null);
        const history=await query('SELECT * FROM moveon.status_history ORDER BY id');
        assert.equal(history.length,6);
        assert.equal(history[2].admin_id,'cognito-test-sub');
        assert.equal(history[2].note,'Incorrect details');
        assert.equal(history[5].admin_id,null);
        assert.equal(history[5].old_status,'more_info_required');
        assert.ok(history.every(item=>item.changed_at));
        await fails('DELETE FROM moveon.status_history');
      });
      await scenario('Approval is private and every offered rate must be priced or quoted',async()=>{
        await review();
        assert.deepEqual(await visible(),[]);
        await fails("SELECT moveon.transition($1,'published','sub')",'23514',[id]);
        await price();
        await run("INSERT INTO moveon.rates VALUES ($1,'monthly',300000)",id);
        await fails("SELECT moveon.transition($1,'published','sub')",'23514',[id]);
        await run("UPDATE moveon.rates SET quote_required=true WHERE period='monthly'");
        await change('published');
        assert.equal((await visible()).length,1);
      });
      await scenario('Public allowlist contains only customer prices, no private fields',async()=>{
        await review();await price();await change('published');
        const [row]=await visible();
        assert.deepEqual(Object.keys(row),['id','title','category','style','city','summary','description','condition',
          'length','width','height','dimension_unit','equipment','power_sources','event_use','business_use',
          'availability','available_from','preferred_periods','prices','photos']);
        assert.deepEqual(row.prices,[{period:'daily',customerPaise:142222,quoteRequired:false},
          {period:'event',customerPaise:null,quoteRequired:true}]);
        assert.doesNotMatch(JSON.stringify(row),/123456|commission|PRIVATE_RC|owner@example|Private location/);
        await change('inactive'); assert.deepEqual(await visible(),[]);
        await change('published'); await change('archived'); assert.deepEqual(await visible(),[]);
      });
      await scenario('Approved rate changes require recheck before first publication',async()=>{
        await review(); await price();
        await run("UPDATE moveon.rates SET owner_paise=125000 WHERE period='daily'");
        await fails("SELECT moveon.transition($1,'published','sub')",'23514',[id]);
        assert.deepEqual(await visible(),[]);
        await run("UPDATE moveon.rates SET needs_recheck=false, customer_paise=150000 WHERE period='daily'");
        await change('published');
        assert.equal((await visible())[0].prices[0].customerPaise,150000);
      });
      await scenario('Published price stays fixed until a separate pricing update',async()=>{
        await review(); await price(); await change('published');
        await run("UPDATE moveon.rates SET owner_paise=130000, customer_paise=151000 WHERE period='daily'");
        assert.equal((await visible())[0].prices[0].customerPaise,142222);
        await run("UPDATE moveon.rates SET customer_paise=151000, needs_recheck=false WHERE period='daily'");
        assert.equal((await visible())[0].prices[0].customerPaise,151000);
      });
      await scenario('Published owner rate change flags review and preserves customer price',async()=>{
        await review();await price();await change('published');
        await run("UPDATE moveon.rates SET owner_paise=121212 WHERE period='daily'");
        assert.equal((await one("SELECT needs_recheck FROM moveon.rates WHERE period='daily'")).needs_recheck,true);
        assert.equal((await visible())[0].prices[0].customerPaise,142222);
        await fails("UPDATE moveon.rates SET customer_paise=NULL WHERE period='daily'");
        await change('inactive');
        await fails("SELECT moveon.transition($1,'published','sub')",'23514',[id]);
      });
      await scenario('Exact prices, fixed commission and numeric rate minimum',async()=>{
        await fails("DELETE FROM moveon.rates WHERE period='daily'");
        await fails("UPDATE moveon.rates SET owner_paise=-1");
        await fails("UPDATE moveon.rates SET commission_type='fixed',commission_value=0.5");
        await run("UPDATE moveon.rates SET commission_type='fixed',commission_value=2200 WHERE period='daily'");
        assert.equal(parsePaise('1234.56'),123456);
        assert.equal(parsePaise('0.29'),29);
        assert.equal(parsePaise('1.999'),null);
      });
      await scenario('Owner details, equipment, dimensions, water and availability constraints',async()=>{
        for(const bad of ["full_name='  '","owner_type='business'","mobile='123'","pin='000000'","email='bad'"])
          await fails('UPDATE moveon.owners SET '+bad);
        for(const bad of ['width=0','manufacture_year=9999','generator_kva=NULL','serving_windows=NULL',
          'fresh_litres=NULL','operational=false','exclusions=true','inspection=true',"availability='from_date'",
          'delivery=true',"equipment=ARRAY['invalid']","registration_number=NULL"])
          await fails('UPDATE moveon.listings SET '+bad);
      });
      await scenario('Four explicit versioned consents are required',async()=>{
        await fails('DELETE FROM moveon.consents');
        const other=await insert('listings',{...vehicle,idempotency_key:randomUUID()});
        await run("INSERT INTO moveon.rates VALUES ($1,'monthly',100000)",other);
        await fails('SET CONSTRAINTS ALL IMMEDIATE');
        await db.exec('ROLLBACK TO scenario');
      });
      await scenario('Document deletion audit requires a no-open-deal confirmation',async()=>{
        const confirmed = "INSERT INTO moveon.admin_audit(listing_id,admin_id,action,no_open_deal_confirmed) VALUES ($1,'sub','delete_documents',true)";
        await fails(confirmed,'23514',[id]);
        await change('under_review');
        await change('rejected','Ownership needs verification');
        await fails("INSERT INTO moveon.admin_audit(listing_id,admin_id,action) VALUES ($1,'sub','delete_documents')",'23514',[id]);
        await run(confirmed,id);
        assert.equal((await one('SELECT admin_id FROM moveon.admin_audit')).admin_id,'sub');
        await fails('DELETE FROM moveon.admin_audit');
      });
      await scenario('Only approved processed photos appear, never private keys or documents',async()=>{
        const session=await one(`INSERT INTO moveon.upload_sessions(token_hash,expires_at,listing_id)
          VALUES (decode(repeat('ab',32),'hex'),now()+interval '1 hour',$1) RETURNING id`,[id]);
        await run(`INSERT INTO moveon.files(session_id,private_key,display_name,kind,content_type,byte_count,
          verified_at,processed_key,approved_by,public_key,document_type) VALUES
          ($1,'private/a','a.jpg','photo','image/jpeg',100,now(),'processed/a','sub','approved/a',NULL),
          ($1,'private/b','b.jpg','photo','image/jpeg',100,now(),'processed/b',NULL,NULL,NULL),
          ($1,'private/c','c.pdf','document','application/pdf',100,now(),NULL,NULL,NULL,'ownership')`,session.id);
        await fails("UPDATE moveon.files SET public_key='unapproved' WHERE approved_by IS NULL");
        await review();await price();await change('published');
        assert.deepEqual((await visible())[0].photos,['approved/a']);
      });
    } finally {
      try {await db.exec('ROLLBACK');} finally {await db.close();}
    }
  });

  await test('Valid submission and optional documents',()=>{
    assert.deepEqual(validateSubmission(submission(),rules),{});
  });
  await test('Stored file signature and size checks reject a renamed executable',()=>{
    const photo = {type:'image/jpeg',size:5000};
    const jpeg = Uint8Array.of(0xff,0xd8,0xff);
    assert.equal(matchesStoredFile('photos',photo,5000,Uint8Array.of(0x4d,0x5a)),false);
    assert.equal(matchesStoredFile('photos',photo,4999,jpeg),false);
    assert.equal(matchesStoredFile('photos',photo,5000,jpeg),true);
  });
  await test('Field errors for conditional and private inputs',()=>{
    const x=submission();
    Object.assign(x.owner,{owner_type:'business',email:'bad',pin:'000000',mobile:'1'});
    Object.assign(x.vehicle,{generator_kva:0,serving_windows:0,fresh_litres:null,manufacture_year:2027,
      availability:'from_date',available_from:'2027-02-29',delivery:true,operational:false});
    x.rates={event:'quote'}; x.consents.contact=false;
    const result=validateSubmission(x,rules);
    for(const field of ['owner.business_name','owner.email','owner.pin','owner.mobile','vehicle.generator_kva',
      'vehicle.serving_windows','vehicle.fresh_litres','vehicle.manufacture_year','vehicle.available_from',
      'vehicle.delivery_radius_km','vehicle.operational_explanation','rates','consents.contact']) assert.ok(result[field],field);
  });
  await test('File metadata limits, extension checks and cover selection',()=>{
    for(const n of [2,3,15,16]){
      const x=submission();
      x.photos=Array.from({length:n},(_,i)=>x.photos[Math.min(i,2)]);
      assert.equal(!validateSubmission(x,rules).photos,n>=3 && n<=15);
    }
    const x=submission();
    x.photos[0].size=11*1024*1024;
    x.photos[1].name='fake.exe';
    x.photos[2].cover=true;
    x.documents=Array(11).fill({name:'file.pdf',size:1024,type:'application/pdf',document_type:'aadhaar'});
    const result=validateSubmission(x,rules);
    for(const field of ['photos.0.size','photos.1.type','photos.cover','documents','documents.0.document_type'])
      assert.ok(result[field],field);
  });
}
