// Быстрый тест территории из трека
const testCoordinates = "55.763197422559074,38.67497993468458;55.76868385053223,38.68147838502982;55.773314320562214,38.685086587625825;55.77430589340705,38.6800510046181;55.77268100036164,38.67866743703322;55.76951460463037,38.6555005374316;55.765495807408286,38.65675508745413;55.76570170859956,38.66282117612766;55.76414530698899,38.663090464708084;55.76137641262634,38.67003361470093;55.76135049378498,38.671912291241235;55.76246898441334,38.673880451476016";

const testData = {
  userId: "test_user_123",
  coordinates: testCoordinates
};

console.log('🧪 Testing territory creation...');
console.log('📊 Test data:', JSON.stringify(testData, null, 2));

// Тест через curl (запустить после старта сервера)
const curlCommand = `curl -X POST http://localhost:3003/territories/from-track \\
 -H "Content-Type: application/json" \\
 -d '${JSON.stringify(testData)}'`;

console.log('\n🚀 Run this command after starting the server:');
console.log(curlCommand);

