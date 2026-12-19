#![no_std]
use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, token, Address, Env, String,
};
#[cfg(test)]
mod test;
#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct Invoice {
    pub merchant: Address,
    pub amount: i128,
    pub paid_by: Option<Address>,
    pub paid_at: Option<u64>,
}
#[contracttype]
struct Key(Address, String);
#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    InvalidId = 1,
    InvalidAmount = 2,
    InvoiceExists = 3,
    NotFound = 4,
    AlreadyPaid = 5,
    SelfPayment = 6,
}
fn valid(id: &String) -> bool {
    let n = id.len() as usize;
    if !(1..=32).contains(&n) {
        return false;
    }
    let mut buf = [0; 32];
    id.copy_into_slice(&mut buf[..n]);
    buf[..n]
        .iter()
        .all(|b| b.is_ascii_uppercase() || b.is_ascii_digit() || *b == b'-')
}
#[contract]
pub struct OrbitOnce;
#[contractimpl]
impl OrbitOnce {
    pub fn __constructor(env: Env, native: Address) {
        env.storage()
            .instance()
            .set(&symbol_short!("native"), &native)
    }
    pub fn native(env: Env) -> Address {
        env.storage()
            .instance()
            .get(&symbol_short!("native"))
            .unwrap()
    }
    pub fn get_invoice(env: Env, merchant: Address, id: String) -> Option<Invoice> {
        env.storage().persistent().get(&Key(merchant, id))
    }
    pub fn create_invoice(
        env: Env,
        merchant: Address,
        id: String,
        amount: i128,
    ) -> Result<(), Error> {
        merchant.require_auth();
        if !valid(&id) {
            return Err(Error::InvalidId);
        }
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        let key = Key(merchant.clone(), id);
        let store = env.storage().persistent();
        if store.has(&key) {
            return Err(Error::InvoiceExists);
        }
        store.set(
            &key,
            &Invoice {
                merchant,
                amount,
                paid_by: None,
                paid_at: None,
            },
        );
        Ok(())
    }
    pub fn pay_invoice(
        env: Env,
        payer: Address,
        merchant: Address,
        id: String,
    ) -> Result<(), Error> {
        payer.require_auth();
        if !valid(&id) {
            return Err(Error::InvalidId);
        }
        let key = Key(merchant, id);
        let store = env.storage().persistent();
        let mut record: Invoice = store.get(&key).ok_or(Error::NotFound)?;
        if record.paid_by.is_some() {
            return Err(Error::AlreadyPaid);
        }
        if payer == record.merchant {
            return Err(Error::SelfPayment);
        }
        token::Client::new(&env, &Self::native(env.clone())).transfer(
            &payer,
            &record.merchant,
            &record.amount,
        );
        record.paid_by = Some(payer);
        record.paid_at = Some(env.ledger().timestamp());
        store.set(&key, &record);
        Ok(())
    }
}
