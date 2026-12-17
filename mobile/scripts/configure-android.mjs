// Stamp the release version and, when a keystore is present, wire release signing.
// Run after `npx cap add android` and before the Gradle build. Safe to run twice.
import {existsSync,readFileSync,writeFileSync} from 'node:fs'

const file='android/app/build.gradle'
const pkg=JSON.parse(readFileSync('../package.json','utf8'))
const [major,minor,patch]=pkg.version.split('.').map(Number)
const code=major*10000+minor*100+patch
let gradle=readFileSync(file,'utf8')

gradle=gradle
 .replace(/versionCode\s+\d+/,'versionCode '+code)
 .replace(/versionName\s+"[^"]*"/,'versionName "'+pkg.version+'"')

if(existsSync('android/app/release.keystore')){
 const signing=`
    signingConfigs {
        release {
            storeFile file(System.getenv("KEYSTORE_PATH") ?: "release.keystore")
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias System.getenv("KEY_ALIAS")
            keyPassword System.getenv("KEY_PASSWORD")
        }
    }
`
 if(!gradle.includes('signingConfigs')){
  gradle=gradle.replace(/android\s*\{/,'android {'+signing)
 }
 if(!gradle.includes('signingConfig signingConfigs.release')){
  gradle=gradle.replace(/(buildTypes\s*\{[\s\S]*?release\s*\{)/,'$1\n            signingConfig signingConfigs.release')
 }
 console.log('Release signing configured from android/app/release.keystore')
}else{
 console.log('No android/app/release.keystore found: building an unsigned release/debug variant')
}

writeFileSync(file,gradle)
console.log('Android version '+pkg.version+' ('+code+')')
