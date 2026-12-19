use super::*;
use soroban_sdk::{testutils::Address as _, token, Address, Env, String};
#[test]
fn settlement() {
    let e = Env::default();
    e.mock_all_auths();
    let m = Address::generate(&e);
    let a = Address::generate(&e);
    let t = e
        .register_stellar_asset_contract_v2(Address::generate(&e))
        .address();
    token::StellarAssetClient::new(&e, &t).mint(&a, &100);
    let c = OrbitOnceClient::new(&e, &e.register(OrbitOnce, (&t,)));
    let id = String::from_str(&e, "INV-001");
    c.create_invoice(&m, &id, &70);
    c.pay_invoice(&a, &m, &id);
    assert_eq!(token::Client::new(&e, &t).balance(&m), 70);
}
#[test]
fn rules() {
    let e = Env::default();
    e.mock_all_auths();
    let m = Address::generate(&e);
    let a = Address::generate(&e);
    let b = Address::generate(&e);
    let t = e
        .register_stellar_asset_contract_v2(Address::generate(&e))
        .address();
    token::StellarAssetClient::new(&e, &t).mint(&a, &100);
    let c = OrbitOnceClient::new(&e, &e.register(OrbitOnce, (&t,)));
    let id = String::from_str(&e, "INV-001");
    for bad in [
        "",
        "lower",
        "A B",
        "INV_1",
        "Ö",
        "012345678901234567890123456789012",
    ] {
        assert_eq!(
            c.try_create_invoice(&m, &String::from_str(&e, bad), &1),
            Err(Ok(Error::InvalidId))
        );
    }
    for n in [-1, 0] {
        assert_eq!(
            c.try_create_invoice(&m, &id, &n),
            Err(Ok(Error::InvalidAmount))
        );
    }
    assert_eq!(c.try_pay_invoice(&a, &m, &id), Err(Ok(Error::NotFound)));
    c.create_invoice(&m, &id, &70);
    c.create_invoice(&b, &id, &1);
    assert_eq!(
        c.try_create_invoice(&m, &id, &90),
        Err(Ok(Error::InvoiceExists))
    );
    assert_eq!(c.try_pay_invoice(&m, &m, &id), Err(Ok(Error::SelfPayment)));
    let before = c.get_invoice(&m, &id).unwrap();
    assert!(before.paid_by.is_none());
    assert!(c.try_pay_invoice(&b, &m, &id).is_err());
    assert_eq!(c.get_invoice(&m, &id).unwrap(), before);
    let sac = token::Client::new(&e, &t);
    assert_eq!(sac.balance(&m), 0);
    c.pay_invoice(&a, &m, &id);
    assert_eq!(e.auths()[0].0, a);
    assert_eq!(
        c.try_create_invoice(&m, &id, &1),
        Err(Ok(Error::InvoiceExists))
    );
    for payer in [&a, &b] {
        assert_eq!(
            c.try_pay_invoice(payer, &m, &id),
            Err(Ok(Error::AlreadyPaid))
        );
    }
    let paid = c.get_invoice(&m, &id).unwrap();
    assert_eq!(paid.paid_by, Some(a.clone()));
    assert!(paid.paid_at.is_some());
    assert_eq!(sac.balance(&m), 70);
    assert_eq!(sac.balance(&a), 30);
    assert_eq!(c.get_invoice(&b, &id).unwrap().amount, 1);
}
#[test]
fn requires_correct_signer() {
    use soroban_sdk::{
        testutils::{MockAuth, MockAuthInvoke},
        IntoVal,
    };
    let e = Env::default();
    let m = Address::generate(&e);
    let a = Address::generate(&e);
    let t = e
        .register_stellar_asset_contract_v2(Address::generate(&e))
        .address();
    let c = OrbitOnceClient::new(&e, &e.register(OrbitOnce, (&t,)));
    let id = String::from_str(&e, "Z");
    let call = MockAuthInvoke {
        contract: &c.address,
        fn_name: "create_invoice",
        args: (&m, &id, 1i128).into_val(&e),
        sub_invokes: &[],
    };
    assert!(c
        .mock_auths(&[MockAuth {
            address: &a,
            invoke: &call
        }])
        .try_create_invoice(&m, &id, &1)
        .is_err());
    c.mock_auths(&[MockAuth {
        address: &m,
        invoke: &call,
    }])
    .create_invoice(&m, &id, &1);
    let call = MockAuthInvoke {
        contract: &c.address,
        fn_name: "pay_invoice",
        args: (&a, &m, &id).into_val(&e),
        sub_invokes: &[],
    };
    token::StellarAssetClient::new(&e, &t)
        .mock_all_auths()
        .mint(&a, &10);
    assert!(c
        .mock_auths(&[MockAuth {
            address: &m,
            invoke: &call
        }])
        .try_pay_invoice(&a, &m, &id)
        .is_err());
    assert!(c.get_invoice(&m, &id).unwrap().paid_by.is_none());
}
