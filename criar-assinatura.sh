#!/usr/bin/env bash
# Cria a sua chave de assinatura (keystore) e o keystore.properties usado pelo Gradle.
# Rode UMA vez. Guarde o arquivo .jks e a senha em local seguro (faça backup!).
set -e
cd "$(dirname "$0")"

if [ -f keystore.properties ]; then
  echo "Já existe um keystore.properties. Apague-o (e o .jks) só se quiser trocar de chave."
  exit 1
fi
command -v keytool >/dev/null || { echo "keytool não encontrado. Instale o JDK 17 (ou use o JDK do Android Studio)."; exit 1; }

read -r -p "Seu nome (aparece no certificado): " NOME
read -r -p "Identificador do app, só minúsculas, ex.: br.com.seunome.letras: " APPID
read -r -s -p "Crie uma senha (letras, números, - _ . ; mínimo 6): " SENHA; echo
read -r -s -p "Repita a senha: " SENHA2; echo

[ "$SENHA" = "$SENHA2" ] || { echo "As senhas não conferem."; exit 1; }
[[ "$SENHA" =~ ^[A-Za-z0-9._-]{6,}$ ]] || { echo "Senha inválida: use só letras, números, ponto, hífen ou _ (mínimo 6)."; exit 1; }
[[ "$APPID" =~ ^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$ ]] || { echo "Identificador inválido. Exemplo: br.com.seunome.letras"; exit 1; }
NOME_LIMPO=$(echo "$NOME" | tr -d ',="\\+<>#;' | sed 's/  */ /g')
# o certificado guarda o nome sem acentos (evita problemas de codificação do terminal)
NOME_ASCII=$(printf '%s' "$NOME_LIMPO" | LC_ALL=C.UTF-8 iconv -f UTF-8 -t ASCII//TRANSLIT 2>/dev/null | tr -d "'^\`~\"?" || true)
[ -n "$NOME_ASCII" ] || NOME_ASCII=$(printf '%s' "$NOME_LIMPO" | LC_ALL=C tr -cd 'A-Za-z0-9 .-')
[ -n "$NOME_ASCII" ] || { echo "Informe o nome."; exit 1; }
NOME_LIMPO="$NOME_ASCII"

JKS="letras-release.jks"
keytool -genkeypair -v \
  -keystore "$JKS" -alias letras \
  -keyalg RSA -keysize 4096 -validity 36500 \
  -storepass "$SENHA" -keypass "$SENHA" \
  -dname "CN=$NOME_LIMPO, O=$NOME_LIMPO, C=BR"

cat > keystore.properties <<PROPS
storeFile=$JKS
storePassword=$SENHA
keyAlias=letras
keyPassword=$SENHA
applicationId=$APPID
PROPS
chmod 600 keystore.properties "$JKS" 2>/dev/null || true

echo
echo "Pronto. Impressão digital (SHA-256) da sua chave, usada no registro do app:"
keytool -list -v -keystore "$JKS" -alias letras -storepass "$SENHA" | grep "SHA256:"
echo
echo "Agora compile:  ./gradlew assembleRelease"
echo "APK: app/build/outputs/apk/release/app-release.apk"
echo "FAÇA BACKUP de $JKS e da senha. Sem eles não dá para atualizar nem registrar o app."
