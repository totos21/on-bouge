// Bouton de tir pour « On bouge ! » : M5Stack Atom Lite, vu par Windows comme un petit clavier Bluetooth.
// Chaque appui envoie la touche F13, qu'aucun clavier courant ne possède : elle ne gêne donc pas les autres logiciels.
// Carte Arduino : M5Atom (paquet M5Stack). Aucune bibliothèque à ajouter.
//
// Voyant : bleu qui clignote = attend le PC ; vert = connecté ; éclair blanc = tir ; rouge = connexions oubliées.
// Oublier les PC connus : débrancher, garder le bouton de l'Atom appuyé, rebrancher, et tenir 3 secondes.
#include <BLEDevice.h>
#include <BLEHIDDevice.h>
#include <BLE2902.h>
#include <esp_gap_ble_api.h>

const char *NOM = "Bouton On bouge";
const uint8_t TOUCHE = 0x68;          // F13
const int BOUTON_ATOM = 39;           // bouton sur le dessus (appuyé = 0)
const int BOUTON_EXTERNE = 32;        // bouton ajouté, entre G32 et GND (appuyé = 0)
const int VOYANT = 27;

// Un clavier tout simple : 1 octet de touches spéciales, 1 réservé, 6 touches
static const uint8_t DESCRIPTION[] = {
  0x05, 0x01, 0x09, 0x06, 0xA1, 0x01, 0x85, 0x01,
  0x05, 0x07, 0x19, 0xE0, 0x29, 0xE7, 0x15, 0x00, 0x25, 0x01, 0x75, 0x01, 0x95, 0x08, 0x81, 0x02,
  0x95, 0x01, 0x75, 0x08, 0x81, 0x01,
  0x95, 0x06, 0x75, 0x08, 0x15, 0x00, 0x25, 0x73, 0x05, 0x07, 0x19, 0x00, 0x29, 0x73, 0x81, 0x00,
  0xC0
};

BLEServer *serveur;
BLECharacteristic *entree;
BLE2902 *abonnement;
volatile bool connecte = false, relancer = false;

class Connexion : public BLEServerCallbacks {
  void onConnect(BLEServer *, esp_ble_gatts_cb_param_t *p) override {
    // Un PC déjà jumelé ne se réabonne pas toujours après un redémarrage de l'Atom : on le fait pour lui.
    abonnement->setNotifications(true);
    esp_ble_set_encryption(p->connect.remote_bda, ESP_BLE_SEC_ENCRYPT_NO_MITM);
    serveur->updateConnParams(p->connect.remote_bda, 6, 12, 0, 400);   // échanges toutes les 7,5 à 15 ms
    connecte = true;
  }
  void onDisconnect(BLEServer *) override {
    connecte = false;
    relancer = true;
  }
};

void voyant(uint8_t r, uint8_t v, uint8_t b) {
  static uint32_t avant = 0xFFFFFFFF;
  const uint32_t c = (uint32_t)r << 16 | (uint32_t)v << 8 | b;
  if (c != avant) { avant = c; rgbLedWrite(VOYANT, r, v, b); }
}

void oublierLesPC() {
  int n = esp_ble_get_bond_device_num();
  if (n <= 0) return;
  esp_ble_bond_dev_t *liste = (esp_ble_bond_dev_t *)malloc(sizeof(esp_ble_bond_dev_t) * n);
  if (!liste) return;
  esp_ble_get_bond_device_list(&n, liste);
  for (int i = 0; i < n; i++) esp_ble_remove_bond_device(liste[i].bd_addr);
  free(liste);
}

bool appuye() { return digitalRead(BOUTON_ATOM) == LOW || digitalRead(BOUTON_EXTERNE) == LOW; }

void envoyer(bool bas) {
  uint8_t r[8] = { 0, 0, (uint8_t)(bas ? TOUCHE : 0), 0, 0, 0, 0, 0 };
  entree->setValue(r, sizeof(r));
  if (connecte) entree->notify();
}

void setup() {
  Serial.begin(115200);
  pinMode(BOUTON_ATOM, INPUT);
  pinMode(BOUTON_EXTERNE, INPUT_PULLUP);
  delay(20);
  bool oublier = digitalRead(BOUTON_ATOM) == LOW;
  for (int i = 0; i < 300 && oublier; i++) { delay(10); oublier = digitalRead(BOUTON_ATOM) == LOW; }

  BLEDevice::init(NOM);
  if (oublier) { voyant(60, 0, 0); oublierLesPC(); delay(1000); }

  serveur = BLEDevice::createServer();
  serveur->setCallbacks(new Connexion());
  BLEHIDDevice *hid = new BLEHIDDevice(serveur);
  entree = hid->inputReport(1);
  abonnement = (BLE2902 *)entree->getDescriptorByUUID((uint16_t)0x2902);
  hid->manufacturer()->setValue(String("On bouge"));
  hid->pnp(0x02, 0xE502, 0xA111, 0x0210);
  hid->hidInfo(0x00, 0x01);

  BLESecurity securite;                                  // jumelage chiffré, sans code à taper
  securite.setAuthenticationMode(ESP_LE_AUTH_REQ_SC_BOND);
  securite.setCapability(ESP_IO_CAP_NONE);
  securite.setInitEncryptionKey(ESP_BLE_ENC_KEY_MASK | ESP_BLE_ID_KEY_MASK);
  securite.setRespEncryptionKey(ESP_BLE_ENC_KEY_MASK | ESP_BLE_ID_KEY_MASK);

  hid->reportMap((uint8_t *)DESCRIPTION, sizeof(DESCRIPTION));
  hid->startServices();
  hid->setBatteryLevel(100);

  BLEAdvertising *annonce = BLEDevice::getAdvertising();
  annonce->setAppearance(HID_KEYBOARD);
  annonce->addServiceUUID(hid->hidService()->getUUID());
  annonce->setScanResponse(true);
  annonce->start();
  Serial.println("Pret : cherchez « Bouton On bouge » dans le Bluetooth du PC.");
}

void loop() {
  static bool etat = false;
  static uint32_t change = 0, eclair = 0;
  static uint8_t suite = 0;
  const uint32_t t = millis();

  // 3 lectures identiques de suite, puis 25 ms sans rien accepter : pas de tir en double, et quasi aucun retard
  const bool a = appuye();
  suite = (a != etat && t - change > 25) ? suite + 1 : 0;
  if (suite >= 3) {
    etat = a; change = t; suite = 0;
    envoyer(etat);
    if (etat) { eclair = t + 70; Serial.println(connecte ? "Tir" : "Appui (pas encore connecte)"); }
  }

  if (relancer) { relancer = false; delay(200); BLEDevice::startAdvertising(); }

  if ((int32_t)(eclair - t) > 0) voyant(70, 70, 70);
  else if (connecte) voyant(0, 30, 0);
  else voyant(0, 0, (t / 500) % 2 ? 40 : 0);
  delay(1);
}
